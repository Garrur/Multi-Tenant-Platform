/**
 * Seed script — populates NeonDB with:
 *   - 4 Roles + 20 Permissions
 *   - 5 Tenants (each with subscription)
 *   - ~2,000 users per tenant = 10,000+ total
 *   - Activity logs and usage metrics per tenant
 *
 * Run: node prisma/seed.js
 */

import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';

const prisma = new PrismaClient();

const ROLES = [
  { name: 'SuperAdmin', description: 'Full platform access' },
  { name: 'TenantAdmin', description: 'Full access within a tenant' },
  { name: 'Manager', description: 'Read + write within tenant' },
  { name: 'User', description: 'Read-only within tenant' },
];

const PERMISSIONS = [
  { action: 'users:read' }, { action: 'users:write' }, { action: 'users:delete' },
  { action: 'tenants:read' }, { action: 'tenants:write' }, { action: 'tenants:delete' },
  { action: 'roles:read' }, { action: 'roles:write' },
  { action: 'subscriptions:read' }, { action: 'subscriptions:write' },
  { action: 'activity-logs:read' },
  { action: 'usage-metrics:read' },
  { action: 'billing:read' }, { action: 'billing:write' },
  { action: 'settings:read' }, { action: 'settings:write' },
  { action: 'reports:read' }, { action: 'reports:export' },
  { action: 'api:full-access' }, { action: 'audit:read' },
];

const ROLE_PERMISSION_MAP = {
  SuperAdmin: PERMISSIONS.map((p) => p.action),
  TenantAdmin: ['users:read','users:write','users:delete','roles:read','subscriptions:read','activity-logs:read','usage-metrics:read','settings:read','settings:write','reports:read','reports:export'],
  Manager: ['users:read','users:write','activity-logs:read','usage-metrics:read','reports:read'],
  User: ['users:read','usage-metrics:read'],
};

const TENANTS = [
  { name: 'Acme Corp', slug: 'acme', plan: 'ENTERPRISE' },
  { name: 'Globex Inc', slug: 'globex', plan: 'PROFESSIONAL' },
  { name: 'Initech', slug: 'initech', plan: 'STARTER' },
  { name: 'Umbrella Ltd', slug: 'umbrella', plan: 'FREE' },
  { name: 'Tyrell Corp', slug: 'tyrell', plan: 'PROFESSIONAL' },
];

const PLAN_LIMITS = {
  FREE:         { maxUsers: 5,    maxApiCalls: 10_000,  maxStorageMb: 500 },
  STARTER:      { maxUsers: 25,   maxApiCalls: 100_000, maxStorageMb: 5_000 },
  PROFESSIONAL: { maxUsers: 100,  maxApiCalls: 500_000, maxStorageMb: 20_000 },
  ENTERPRISE:   { maxUsers: 9999, maxApiCalls: 9_999_999, maxStorageMb: 100_000 },
};

async function main() {
  console.log('🌱 Starting seed...');

  // ─── 1. Permissions ──────────────────────────────────────────────────────
  console.log('Creating permissions...');
  const createdPerms = {};
  for (const p of PERMISSIONS) {
    const perm = await prisma.permission.upsert({ where: { action: p.action }, create: p, update: {} });
    createdPerms[p.action] = perm;
  }

  // ─── 2. Roles ────────────────────────────────────────────────────────────
  console.log('Creating roles...');
  const createdRoles = {};
  for (const r of ROLES) {
    const role = await prisma.role.upsert({ where: { name: r.name }, create: r, update: {} });
    createdRoles[r.name] = role;
    // Assign permissions
    const permActions = ROLE_PERMISSION_MAP[r.name] || [];
    for (const action of permActions) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: createdPerms[action].id } },
        create: { roleId: role.id, permissionId: createdPerms[action].id },
        update: {},
      });
    }
  }

  // ─── 3. Tenants + Subscriptions + Users ─────────────────────────────────
  const defaultHash = await bcrypt.hash('Password123!', 12);
  let totalUsers = 0;

  for (const td of TENANTS) {
    console.log(`Processing tenant: ${td.name}`);
    const limits = PLAN_LIMITS[td.plan];

    const tenant = await prisma.tenant.upsert({
      where: { slug: td.slug },
      create: { name: td.name, slug: td.slug, isActive: true },
      update: {},
    });

    await prisma.subscription.upsert({
      where: { tenantId: tenant.id },
      create: { tenantId: tenant.id, plan: td.plan, status: 'ACTIVE', ...limits },
      update: { plan: td.plan, ...limits },
    });

    // Seed admin user
    await prisma.user.upsert({
      where: { tenantId_email: { tenantId: tenant.id, email: `admin@${td.slug}.com` } },
      create: {
        tenantId: tenant.id, roleId: createdRoles.TenantAdmin.id,
        email: `admin@${td.slug}.com`, passwordHash: defaultHash,
        firstName: 'Admin', lastName: td.name, status: 'ACTIVE',
      },
      update: {},
    });

    // Batch-insert ~2000 users per tenant (10k+ total)
    const USER_COUNT = 2000;
    const BATCH_SIZE = 100;
    const roleNames = ['Manager', 'User', 'User', 'User']; // weighted distribution

    for (let b = 0; b < USER_COUNT / BATCH_SIZE; b++) {
      const users = Array.from({ length: BATCH_SIZE }, (_, i) => {
        const idx = b * BATCH_SIZE + i;
        const roleName = roleNames[idx % roleNames.length];
        return {
          id: randomUUID(),
          tenantId: tenant.id,
          roleId: createdRoles[roleName].id,
          email: `user${idx}@${td.slug}.com`,
          passwordHash: defaultHash,
          firstName: `User${idx}`,
          lastName: td.name,
          status: idx % 10 === 0 ? 'INACTIVE' : 'ACTIVE',
          createdAt: new Date(Date.now() - Math.random() * 90 * 86_400_000),
          updatedAt: new Date(),
        };
      });
      await prisma.user.createMany({ data: users, skipDuplicates: true });
      totalUsers += BATCH_SIZE;
    }

    // ─── 4. Usage Metrics (last 30 days) ─────────────────────────────────
    for (let d = 0; d < 30; d++) {
      const date = new Date();
      date.setDate(date.getDate() - d);
      const dateOnly = new Date(date.toDateString());
      for (const metricType of ['API_CALL', 'FEATURE_USE', 'USER_SEAT']) {
        await prisma.usageMetric.upsert({
          where: { tenantId_metricType_date: { tenantId: tenant.id, metricType, date: dateOnly } },
          create: {
            tenantId: tenant.id, metricType,
            value: Math.floor(Math.random() * 5000),
            date: dateOnly,
          },
          update: {},
        });
      }
    }

    console.log(`  ✓ ${td.name}: subscription + ${USER_COUNT} users + 90 metric rows`);
  }

  // ─── 5. Seed SuperAdmin ──────────────────────────────────────────────────
  // SuperAdmin belongs to first tenant but has platform-wide role
  const acme = await prisma.tenant.findUnique({ where: { slug: 'acme' } });
  await prisma.user.upsert({
    where: { tenantId_email: { tenantId: acme.id, email: 'superadmin@platform.io' } },
    create: {
      tenantId: acme.id, roleId: createdRoles.SuperAdmin.id,
      email: 'superadmin@platform.io', passwordHash: defaultHash,
      firstName: 'Super', lastName: 'Admin', status: 'ACTIVE',
    },
    update: {},
  });

  console.log(`\n✅ Seed complete!`);
  console.log(`   Tenants:     ${TENANTS.length}`);
  console.log(`   Total users: ~${totalUsers + TENANTS.length + 1} (+ admins + superadmin)`);
  console.log(`   Roles:       ${ROLES.length}`);
  console.log(`   Permissions: ${PERMISSIONS.length}`);
  console.log(`\n🔑 Login credentials (all passwords: Password123!):`);
  console.log(`   SuperAdmin:  superadmin@platform.io`);
  TENANTS.forEach((t) => console.log(`   TenantAdmin: admin@${t.slug}.com`));
}

main().catch(console.error).finally(() => prisma.$disconnect());
