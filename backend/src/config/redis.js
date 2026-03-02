import Redis from 'ioredis';
import { config } from './env.js';
import { logger } from './logger.js';

// ─── General-purpose Redis client (caching, rate limiting) ─────────────────
const createClient = (opts = {}) => {
  const client = new Redis(config.REDIS_URL, {
    retryStrategy: (times) => Math.min(times * 100, 3000),
    lazyConnect: true,
    ...opts,
  });

  client.on('connect',     () => logger.info('Redis connected'));
  client.on('error',       (err) => logger.error('Redis error', { err: err.message }));
  client.on('reconnecting',() => logger.warn('Redis reconnecting...'));

  return client;
};

// General client — used by caching layer and rate limiter
export const redis = createClient({ maxRetriesPerRequest: 3 });

// BullMQ client — Workers REQUIRE maxRetriesPerRequest: null
// BullMQ creates its own internal connections but you can pass this as opts
export const bullRedisOpts = {
  host: (() => {
    try { return new URL(config.REDIS_URL).hostname; } catch { return '127.0.0.1'; }
  })(),
  port: (() => {
    try { return Number(new URL(config.REDIS_URL).port) || 6379; } catch { return 6379; }
  })(),
  password: (() => {
    try { const u = new URL(config.REDIS_URL); return u.password || undefined; } catch { return undefined; }
  })(),
  maxRetriesPerRequest: null,     // ← required by BullMQ Workers
  retryStrategy: (times) => Math.min(times * 100, 3000),
};

// Graceful shutdown
process.on('SIGTERM', async () => {
  await redis.quit();
});
