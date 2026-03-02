import { redis } from '../config/redis.js';
import { logger } from '../config/logger.js';

/**
 * Read-through cache abstraction.
 *
 * Usage:
 *   const data = await getOrSet(`tenant:${tenantId}:users`, 300, () => db.query());
 */
export async function getOrSet(key, ttlSeconds, fetcher) {
  try {
    const cached = await redis.get(key);
    if (cached) {
      logger.debug('Cache HIT', { key });
      return JSON.parse(cached);
    }

    logger.debug('Cache MISS', { key });
    const data = await fetcher();
    await redis.setex(key, ttlSeconds, JSON.stringify(data));
    return data;
  } catch (err) {
    // Redis error — fall through to fetcher
    logger.warn('Cache error, falling through to DB', { key, err: err.message });
    return fetcher();
  }
}

/**
 * Invalidate cache keys by exact key or glob pattern.
 * For patterns use invalidatePattern('tenant:abc:*')
 */
export async function invalidate(key) {
  try {
    await redis.del(key);
    logger.debug('Cache invalidated', { key });
  } catch (err) {
    logger.warn('Cache invalidation failed', { key, err: err.message });
  }
}

export async function invalidatePattern(pattern) {
  try {
    const keys = await redis.keys(pattern);
    if (keys.length) {
      await redis.del(...keys);
      logger.debug('Cache invalidated by pattern', { pattern, count: keys.length });
    }
  } catch (err) {
    logger.warn('Pattern invalidation failed', { pattern, err: err.message });
  }
}
