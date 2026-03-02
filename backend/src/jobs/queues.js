import { logger } from '../config/logger.js';
import { bullRedisOpts } from '../config/redis.js';

/**
 * Lazily creates and caches a BullMQ Queue by name.
 * Returns null if Redis is unavailable/incompatible.
 */
const _queues = {};

export async function addJob(queueName, jobName, data, opts = {}) {
  try {
    if (!_queues[queueName]) {
      const { Queue } = await import('bullmq');
      _queues[queueName] = new Queue(queueName, {
        connection: bullRedisOpts,
        defaultJobOptions: { attempts: 3, backoff: { type: 'exponential', delay: 2000 } },
      });
    }
    return await _queues[queueName].add(jobName, data, opts);
  } catch (err) {
    logger.warn(`[BullMQ] Job "${jobName}" on queue "${queueName}" skipped: ${err.message}`);
    return null;
  }
}

// Named queue helpers (used by services)
export const emailQueue = {
  add: (jobName, data, opts) => addJob('email', jobName, data, opts),
};
export const usageQueue = {
  add: (jobName, data, opts) => addJob('usage', jobName, data, opts),
};
