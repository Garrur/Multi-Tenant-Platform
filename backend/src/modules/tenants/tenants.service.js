import { prisma } from '../../config/prisma.js';
import { getOrSet, invalidatePattern } from '../../utils/cache.js';
import { AppError } from '../../middleware/errorHandler.js';

export async function listTenants({ page, limit, skip, search }) {
  const where = {
    deletedAt: null,
    ...(search ? { OR: [{ name: { contains: search, mode: 'insensitive' } }, { slug: { contains: search, mode: 'insensitive' } }] } : {}),
  };
  const cacheKey = `tenants:list:${page}:${limit}:${search || ''}`;
  return getOrSet(cacheKey, 60, async () => {
    const [data, total] = await prisma.$transaction([
      prisma.tenant.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' }, include: { subscriptions: true, _count: { select: { users: true } } } }),
      prisma.tenant.count({ where }),
    ]);
    return { data, total };
  });
}

export async function getTenant(id) {
  return getOrSet(`tenant:${id}`, 120, async () => {
    const tenant = await prisma.tenant.findFirst({
      where: { id, deletedAt: null },
      include: { subscriptions: true, _count: { select: { users: { where: { deletedAt: null } } } } },
    });
    if (!tenant) throw new AppError('Tenant not found', 404, 'NOT_FOUND');
    return tenant;
  });
}

export async function updateTenant(id, data) {
  const tenant = await prisma.tenant.update({ where: { id }, data, include: { subscriptions: true } });
  await invalidatePattern(`tenant:${id}*`);
  await invalidatePattern('tenants:list:*');
  return tenant;
}

export async function softDeleteTenant(id) {
  await prisma.tenant.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } });
  await invalidatePattern(`tenant:${id}*`);
  await invalidatePattern('tenants:list:*');
}

export async function getTenantStats(tenantId) {
  return getOrSet(`tenant:${tenantId}:stats`, 300, async () => {
    const [userCount, subscription, recentLogs, todayUsage] = await prisma.$transaction([
      prisma.user.count({ where: { tenantId, deletedAt: null } }),
      prisma.subscription.findUnique({ where: { tenantId } }),
      prisma.activityLog.findMany({ where: { tenantId }, orderBy: { createdAt: 'desc' }, take: 5 }),
      prisma.usageMetric.findMany({ where: { tenantId, date: new Date(new Date().toDateString()) } }),
    ]);
    return { userCount, subscription, recentLogs, todayUsage };
  });
}
