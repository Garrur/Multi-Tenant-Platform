import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import { config } from './config/env.js';
import { logger } from './config/logger.js';
import { prisma } from './config/prisma.js';
import { redis } from './config/redis.js';
import { requestId } from './middleware/requestId.js';
import { errorHandler } from './middleware/errorHandler.js';
import { rateLimiter } from './middleware/rateLimiter.js';

// Route modules
import authRoutes from './modules/auth/auth.routes.js';
import tenantRoutes from './modules/tenants/tenants.routes.js';
import userRoutes from './modules/users/users.routes.js';
import roleRoutes from './modules/roles/roles.routes.js';
import subscriptionRoutes from './modules/subscriptions/subscriptions.routes.js';
import activityLogRoutes from './modules/activity-logs/activityLogs.routes.js';
import usageMetricRoutes from './modules/usage-metrics/usageMetrics.routes.js';

// BullMQ workers loaded lazily in bootstrap() — optional if Redis < 5.0
import { authenticate } from './middleware/authenticate.js';
import { requireRole } from './middleware/authorize.js';
import { asyncHandler } from './middleware/errorHandler.js';
import { sendSuccess } from './utils/response.js';

const app = express();

// ─── BullMQ guard: Redis version check is async and fires as unhandledRejection ──
// Safe to swallow only BullMQ Redis-version errors; everything else re-throws.
process.on('unhandledRejection', (reason, promise) => {
  const msg = reason?.message || String(reason);
  if (msg.includes('Redis version needs to be')) {
    logger.warn(`⚠️  BullMQ disabled — requires Redis >= 5.0 (current: ${msg.match(/Current: ([^\s]+)/)?.[1] ?? 'unknown'}}). Install Redis 7 or use Upstash.`);
    return; // swallow — server continues without BullMQ
  }
  // All other unhandled rejections — log and exit as normal
  logger.error('Unhandled promise rejection', { reason: msg });
  process.exit(1);
});

// ─── Security & Parsing ────────────────────────────────────────────────────
app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({
  origin: config.NODE_ENV === 'production'
    ? process.env.FRONTEND_URL
    : ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Logging & Tracing ─────────────────────────────────────────────────────
app.use(requestId);
app.use(
  morgan('combined', {
    stream: { write: (msg) => logger.http(msg.trim()) },
    skip: (req) => req.path === '/api/v1/health',
  })
);

// ─── Global Rate Limiter ────────────────────────────────────────────────────
app.use('/api', rateLimiter());

// ─── API v1 Routes ─────────────────────────────────────────────────────────
const v1 = express.Router();

v1.get('/health', (req, res) =>
  res.json({ status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString() })
);

v1.use('/auth', authRoutes);
v1.use('/tenants', tenantRoutes);
v1.use('/users', userRoutes);
v1.use('/roles', roleRoutes);
v1.use('/subscriptions', subscriptionRoutes);
v1.use('/activity-logs', activityLogRoutes);
v1.use('/usage-metrics', usageMetricRoutes);

// SuperAdmin: manually trigger usage aggregation job
v1.post(
  '/admin/jobs/trigger-usage-summary',
  authenticate,
  requireRole('SuperAdmin'),
  asyncHandler(async (req, res) => {
    try {
      const { triggerUsageAggregation } = await import('./jobs/scheduler.js');
      const jobId = await triggerUsageAggregation(req.body.date || null);
      sendSuccess(res, { jobId }, 'Usage aggregation job queued');
    } catch {
      sendSuccess(res, null, 'Background jobs not available (Redis < 5.0)');
    }
  })
);

app.use('/api/v1', v1);

// ─── 404 Handler ───────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, code: 'NOT_FOUND', message: `Route ${req.method} ${req.path} not found` });
});

// ─── Global Error Handler ─────────────────────────────────────────────────
app.use(errorHandler);

// ─── Server Boot ───────────────────────────────────────────────────────────
async function bootstrap() {
  try {
    await prisma.$connect();
    logger.info('Database connected');

    redis.connect().catch(() => {}); // ioredis lazy connects — non-blocking

    app.listen(config.PORT, () => {
      logger.info(`🚀 Server running on http://localhost:${config.PORT}`);
      logger.info(`Environment: ${config.NODE_ENV}`);
      logger.info('ℹ️  BullMQ workers require Redis >= 5.0. Run: npm run dev:workers');
    });
  } catch (err) {
    logger.error('Failed to start server', { err: err.message });
    await prisma.$disconnect();
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received — shutting down gracefully');
  await prisma.$disconnect();
  process.exit(0);
});

bootstrap();

export default app;
