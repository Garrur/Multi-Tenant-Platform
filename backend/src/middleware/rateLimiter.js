import { redis } from '../config/redis.js';
import { config } from '../config/env.js';
import { AppError } from './errorHandler.js';

/**
 * Redis sliding-window rate limiter.
 * Key is scoped per tenant (if authenticated) + IP.
 * Options override global defaults per-route.
 */
export const rateLimiter =
  (opts = {}) =>
  async (req, res, next) => {
    const windowMs = opts.windowMs ?? config.RATE_LIMIT_WINDOW_MS;
    const max = opts.max ?? config.RATE_LIMIT_MAX;

    const identifier = req.tenantId
      ? `rl:tenant:${req.tenantId}`
      : `rl:ip:${req.ip}`;

    const now = Date.now();
    const windowStart = now - windowMs;
    const key = `${identifier}:${Math.floor(now / windowMs)}`; // fixed window

    try {
      const pipeline = redis.pipeline();
      pipeline.incr(key);
      pipeline.pexpire(key, windowMs);
      const [[, count]] = await pipeline.exec();

      res.setHeader('X-RateLimit-Limit', max);
      res.setHeader('X-RateLimit-Remaining', Math.max(0, max - count));
      res.setHeader('X-RateLimit-Reset', Math.ceil((now + windowMs) / 1000));

      if (count > max) {
        throw new AppError('Too many requests', 429, 'RATE_LIMIT_EXCEEDED');
      }
    } catch (err) {
      if (err.code === 'RATE_LIMIT_EXCEEDED') return next(err);
      // Redis down — fail open (don't block users)
      next();
      return;
    }
    next();
  };
