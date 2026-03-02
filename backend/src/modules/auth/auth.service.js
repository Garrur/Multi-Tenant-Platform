import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { prisma } from '../../config/prisma.js';
import { config } from '../../config/env.js';
import { AppError } from '../../middleware/errorHandler.js';

const SALT_ROUNDS = 12;

// ─── Token Helpers ─────────────────────────────────────────────────────────

export function generateAccessToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      tenantId: user.tenantId,
      role: user.role?.name,
      email: user.email,
    },
    config.JWT_ACCESS_SECRET,
    { expiresIn: config.JWT_ACCESS_EXPIRES_IN }
  );
}

export function generateRefreshToken() {
  return crypto.randomBytes(64).toString('hex');
}

export async function hashToken(token) {
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  return hash;
}

// ─── Auth Service Methods ──────────────────────────────────────────────────

export async function registerTenant({ email, password, firstName, lastName, tenantSlug, tenantName }) {
  // Check slug uniqueness
  const existing = await prisma.tenant.findUnique({ where: { slug: tenantSlug } });
  if (existing) throw new AppError('Tenant slug already taken', 409, 'DUPLICATE_SLUG');

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  // Fetch "TenantAdmin" role (must exist from seed)
  const adminRole = await prisma.role.findUnique({ where: { name: 'TenantAdmin' } });
  if (!adminRole) throw new AppError('System roles not seeded', 500, 'SETUP_REQUIRED');

  // Create tenant + subscription + user atomically
  const result = await prisma.$transaction(async (tx) => {
    const tenant = await tx.tenant.create({
      data: {
        name: tenantName,
        slug: tenantSlug,
        subscriptions: {
          create: {
            plan: 'FREE',
            status: 'TRIALING',
            maxUsers: 5,
            maxApiCalls: 10000,
            trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
          },
        },
      },
    });

    const user = await tx.user.create({
      data: {
        tenantId: tenant.id,
        roleId: adminRole.id,
        email,
        passwordHash,
        firstName,
        lastName,
        status: 'ACTIVE',
      },
      include: { role: true },
    });

    return { tenant, user };
  });

  return result;
}

export async function loginUser({ email, password }, meta = {}) {
  // Find user across tenants (email is unique per tenant; for login we find by email globally, then verify)
  const users = await prisma.user.findMany({
    where: { email, deletedAt: null },
    include: { role: true, tenant: true },
  });

  if (!users.length) throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');

  // Try each matching user (could be in multiple tenants)
  let matchedUser = null;
  for (const u of users) {
    const valid = await bcrypt.compare(password, u.passwordHash);
    if (valid) { matchedUser = u; break; }
  }

  if (!matchedUser) throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
  if (matchedUser.status === 'INACTIVE' || matchedUser.status === 'SUSPENDED') {
    throw new AppError('Account is not active', 403, 'ACCOUNT_INACTIVE');
  }

  // Rotate: generate new refresh token
  const rawRefresh = generateRefreshToken();
  const tokenHash = await hashToken(rawRefresh);

  await prisma.$transaction([
    prisma.refreshToken.create({
      data: {
        userId: matchedUser.id,
        tokenHash,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        userAgent: meta.userAgent,
        ipAddress: meta.ipAddress,
      },
    }),
    prisma.user.update({
      where: { id: matchedUser.id },
      data: { lastLoginAt: new Date() },
    }),
  ]);

  return {
    accessToken: generateAccessToken(matchedUser),
    refreshToken: rawRefresh,
    user: sanitizeUser(matchedUser),
  };
}

export async function refreshAccessToken(rawToken) {
  const tokenHash = await hashToken(rawToken);

  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: { include: { role: true } } },
  });

  if (!stored || stored.isRevoked || stored.expiresAt < new Date()) {
    throw new AppError('Invalid or expired refresh token', 401, 'INVALID_REFRESH_TOKEN');
  }

  // Refresh token rotation — revoke old, issue new
  const newRaw = generateRefreshToken();
  const newHash = await hashToken(newRaw);

  await prisma.$transaction([
    prisma.refreshToken.update({ where: { id: stored.id }, data: { isRevoked: true } }),
    prisma.refreshToken.create({
      data: {
        userId: stored.userId,
        tokenHash: newHash,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    }),
  ]);

  return {
    accessToken: generateAccessToken(stored.user),
    refreshToken: newRaw,
  };
}

export async function revokeRefreshToken(rawToken) {
  const tokenHash = await hashToken(rawToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash },
    data: { isRevoked: true },
  });
}

export async function revokeAllUserTokens(userId) {
  await prisma.refreshToken.updateMany({
    where: { userId },
    data: { isRevoked: true },
  });
}

function sanitizeUser(user) {
  const { passwordHash, ...safe } = user;
  return safe;
}
