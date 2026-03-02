import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import { invalidatePattern } from '../../utils/cache.js';
import { emailQueue } from '../../jobs/queues.js';

const SALT_ROUNDS = 12;

export async function listUsers(tenantId, { skip, take, search, status, roleId }) {
  const where = {
    tenantId,
    deletedAt: null,
    ...(search ? { OR: [{ firstName: { contains: search, mode: 'insensitive' } }, { lastName: { contains: search, mode: 'insensitive' } }, { email: { contains: search, mode: 'insensitive' } }] } : {}),
    ...(status ? { status } : {}),
    ...(roleId ? { roleId } : {}),
  };
  const [data, total] = await prisma.$transaction([
    prisma.user.findMany({
      where, skip, take,
      orderBy: { createdAt: 'desc' },
      select: { id: true, email: true, firstName: true, lastName: true, status: true, lastLoginAt: true, createdAt: true, role: { select: { id: true, name: true } } },
    }),
    prisma.user.count({ where }),
  ]);
  return { data, total };
}

export async function getUser(userId, tenantId) {
  const user = await prisma.user.findFirst({
    where: { id: userId, tenantId, deletedAt: null },
    include: { role: { include: { rolePermissions: { include: { permission: true } } } } },
  });
  if (!user) throw new AppError('User not found', 404, 'NOT_FOUND');
  const { passwordHash, ...safe } = user;
  return safe;
}

export async function inviteUser({ email, firstName, lastName, roleId }, tenantId, invitedById) {
  // Check subscription seat limit
  const sub = await prisma.subscription.findUnique({ where: { tenantId } });
  const userCount = await prisma.user.count({ where: { tenantId, deletedAt: null } });
  if (sub && userCount >= sub.maxUsers) {
    throw new AppError(`User seat limit (${sub.maxUsers}) reached. Upgrade your plan.`, 402, 'SEAT_LIMIT_REACHED');
  }

  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role) throw new AppError('Role not found', 404, 'ROLE_NOT_FOUND');

  // Temp password — user must reset via email flow
  const tempPassword = crypto.randomBytes(12).toString('base64url');
  const passwordHash = await bcrypt.hash(tempPassword, SALT_ROUNDS);

  const user = await prisma.user.create({
    data: { tenantId, roleId, email, firstName, lastName, passwordHash, status: 'INVITED', invitedById },
    include: { role: true },
  });

  // Queue invite email
  await emailQueue.add('send-invite', {
    type: 'invite',
    to: email,
    firstName,
    tempPassword,
    tenantId,
  });

  await invalidatePattern(`tenant:${tenantId}:users*`);
  return user;
}

export async function updateUserStatus(userId, tenantId, status) {
  const user = await prisma.user.findFirst({ where: { id: userId, tenantId, deletedAt: null } });
  if (!user) throw new AppError('User not found', 404, 'NOT_FOUND');
  const updated = await prisma.user.update({ where: { id: userId }, data: { status } });
  await invalidatePattern(`tenant:${tenantId}:users*`);
  return updated;
}

export async function changeUserRole(userId, tenantId, roleId) {
  const [user, role] = await Promise.all([
    prisma.user.findFirst({ where: { id: userId, tenantId, deletedAt: null } }),
    prisma.role.findUnique({ where: { id: roleId } }),
  ]);
  if (!user) throw new AppError('User not found', 404, 'NOT_FOUND');
  if (!role) throw new AppError('Role not found', 404, 'ROLE_NOT_FOUND');
  const updated = await prisma.user.update({ where: { id: userId }, data: { roleId } });
  await invalidatePattern(`tenant:${tenantId}:users*`);
  return updated;
}

export async function softDeleteUser(userId, tenantId) {
  const user = await prisma.user.findFirst({ where: { id: userId, tenantId, deletedAt: null } });
  if (!user) throw new AppError('User not found', 404, 'NOT_FOUND');
  await prisma.user.update({ where: { id: userId }, data: { deletedAt: new Date(), status: 'INACTIVE' } });
  await invalidatePattern(`tenant:${tenantId}:users*`);
}

export async function requestPasswordReset(email, tenantId) {
  const user = await prisma.user.findFirst({ where: { email, tenantId, deletedAt: null } });
  if (!user) return; // Silent — don't leak existence

  const tempPassword = crypto.randomBytes(12).toString('base64url');
  const passwordHash = await bcrypt.hash(tempPassword, SALT_ROUNDS);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });

  await emailQueue.add('reset-password', {
    type: 'password-reset',
    to: email,
    firstName: user.firstName,
    tempPassword,
  });
}
