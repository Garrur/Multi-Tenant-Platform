import { usageQueue } from './queues.js';
import { logger } from '../config/logger.js';

/**
 * Registers repeatable BullMQ jobs.
 * Called once at server startup.
 */
export async function startScheduler() {
  // Daily usage aggregation — runs at 00:05 UTC every day
  await usageQueue.add(
    'daily-usage-aggregation',
    { date: null }, // worker uses today's date
    {
      repeat: { pattern: '5 0 * * *' },
      jobId: 'daily-usage-aggregation', // idempotent
    }
  );

  logger.info('[Scheduler] Daily usage aggregation job registered (cron: 5 0 * * *)');
}

/**
 * Manually trigger usage aggregation for a specific date.
 * Used via the admin trigger endpoint.
 */
export async function triggerUsageAggregation(date) {
  const job = await usageQueue.add('manual-usage-aggregation', { date }, {
    priority: 1, // high priority
  });
  return job.id;
}
