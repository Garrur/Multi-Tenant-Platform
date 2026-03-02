import { prisma } from '../config/prisma.js';
import { logger } from '../config/logger.js';

/**
 * Audit log middleware — records every state-mutating request.
 * Mount AFTER authenticate so req.user is populated.
 * Non-blocking: errors are logged but don't fail the response.
 */
export const auditLog = (action, resource) => async (req, res, next) => {
  // Intercept res.json to capture the response status
  const originalJson = res.json.bind(res);
  res.json = (body) => {
    // Fire-and-forget audit write
    if (req.user || req.tenantId) {
      const resourceId =
        req.params.id ||
        req.params.userId ||
        req.params.tenantId ||
        body?.data?.id ||
        null;

      prisma.activityLog
        .create({
          data: {
            tenantId: req.tenantId || req.user?.tenantId,
            userId: req.user?.id || null,
            action: typeof action === 'function' ? action(req) : action,
            resource,
            resourceId,
            metadata: {
              method: req.method,
              path: req.path,
              statusCode: res.statusCode,
              body: req.method !== 'GET' ? sanitize(req.body) : undefined,
            },
            ipAddress:
              req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress,
            userAgent: req.headers['user-agent'],
          },
        })
        .catch((err) => logger.error('Audit log write failed', { err: err.message }));
    }
    return originalJson(body);
  };
  next();
};

// Strip sensitive fields before logging
const SENSITIVE = ['password', 'passwordHash', 'token', 'refreshToken', 'secret'];
function sanitize(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  return Object.fromEntries(
    Object.entries(obj).map(([k, v]) => [k, SENSITIVE.includes(k) ? '[REDACTED]' : v])
  );
}
