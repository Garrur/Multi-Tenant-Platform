import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../middleware/errorHandler.js';
import { sendSuccess } from '../../utils/response.js';
import { getOrSet } from '../../utils/cache.js';
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { rateLimiter } from '../../middleware/rateLimiter.js';

const router = Router();
router.use(authenticate, rateLimiter());

// GET /api/v1/usage-metrics?days=30
router.get('/', asyncHandler(async (req, res) => {
  const days = Math.min(90, parseInt(req.query.days) || 30);
  const from = new Date();
  from.setDate(from.getDate() - days);

  const cacheKey = `tenant:${req.tenantId}:metrics:${days}`;
  const metrics = await getOrSet(cacheKey, 300, () =>
    prisma.usageMetric.findMany({
      where: { tenantId: req.tenantId, date: { gte: from } },
      orderBy: { date: 'asc' },
    })
  );

  // Aggregate per metric type for chart consumption
  const summary = metrics.reduce((acc, m) => {
    if (!acc[m.metricType]) acc[m.metricType] = { total: 0, data: [] };
    acc[m.metricType].total += m.value;
    acc[m.metricType].data.push({ date: m.date, value: m.value });
    return acc;
  }, {});

  sendSuccess(res, { summary, raw: metrics });
}));

// POST /api/v1/usage-metrics/track — internal: increment a metric
router.post('/track', asyncHandler(async (req, res) => {
  const { metricType, value = 1 } = req.body;
  const today = new Date(new Date().toDateString());
  await prisma.usageMetric.upsert({
    where: { tenantId_metricType_date: { tenantId: req.tenantId, metricType, date: today } },
    create: { tenantId: req.tenantId, metricType, value, date: today },
    update: { value: { increment: value } },
  });
  sendSuccess(res, null, 'Metric tracked');
}));

export default router;
