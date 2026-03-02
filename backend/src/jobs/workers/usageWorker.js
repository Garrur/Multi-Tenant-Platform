import { Worker } from 'bullmq';
import { bullRedisOpts } from '../../config/redis.js';
import { prisma } from '../../config/prisma.js';
import { logger } from '../../config/logger.js';

/**
 * Usage aggregation worker — runs daily via the scheduler.
 * Counts today's activity log entries per tenant and updates usage_metrics.
 */
export const usageWorker = new Worker(
  'usage',
  async (job) => {
    const { date } = job.data;
    const targetDate = date ? new Date(date) : new Date(new Date().toDateString());

    logger.info('[UsageWorker] Starting daily usage aggregation', { date: targetDate });

    const tenants = await prisma.tenant.findMany({
      where: { isActive: true, deletedAt: null },
      select: { id: true },
    });

    const results = [];
    for (const tenant of tenants) {
      const [apiCallCount, userCount] = await prisma.$transaction([
        prisma.activityLog.count({
          where: {
            tenantId: tenant.id,
            createdAt: { gte: targetDate, lt: new Date(targetDate.getTime() + 86_400_000) },
          },
        }),
        prisma.user.count({ where: { tenantId: tenant.id, deletedAt: null } }),
      ]);

      // Upsert API_CALL metric
      await prisma.usageMetric.upsert({
        where: { tenantId_metricType_date: { tenantId: tenant.id, metricType: 'API_CALL', date: targetDate } },
        create: { tenantId: tenant.id, metricType: 'API_CALL', value: apiCallCount, date: targetDate },
        update: { value: apiCallCount },
      });

      // Upsert USER_SEAT metric
      await prisma.usageMetric.upsert({
        where: { tenantId_metricType_date: { tenantId: tenant.id, metricType: 'USER_SEAT', date: targetDate } },
        create: { tenantId: tenant.id, metricType: 'USER_SEAT', value: userCount, date: targetDate },
        update: { value: userCount },
      });

      results.push({ tenantId: tenant.id, apiCallCount, userCount });
    }

    logger.info('[UsageWorker] Aggregation complete', { tenantsProcessed: tenants.length });
    return results;
  },
  { connection: bullRedisOpts, concurrency: 1 }
);

usageWorker.on('completed', (job) => {
  logger.info(`[UsageWorker] Job completed`, { id: job.id });
});

usageWorker.on('failed', (job, err) => {
  logger.error(`[UsageWorker] Job failed`, { id: job.id, error: err.message });
});
