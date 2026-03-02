import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import { asyncHandler } from '../../middleware/errorHandler.js';
import { sendSuccess } from '../../utils/response.js';
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requireRole } from '../../middleware/authorize.js';
import { auditLog } from '../../middleware/auditLog.js';
import { z } from 'zod';
import { validate } from '../../middleware/validate.js';
import { invalidatePattern } from '../../utils/cache.js';
import { getOrSet } from '../../utils/cache.js';

const updatePlanSchema = z.object({
  plan: z.enum(['FREE', 'STARTER', 'PROFESSIONAL', 'ENTERPRISE']),
  status: z.enum(['ACTIVE', 'TRIALING', 'PAST_DUE', 'CANCELED', 'PAUSED']).optional(),
});

const PLAN_LIMITS = {
  FREE:         { maxUsers: 5,    maxApiCalls: 10_000,  maxStorageMb: 500   },
  STARTER:      { maxUsers: 25,   maxApiCalls: 100_000, maxStorageMb: 5_000 },
  PROFESSIONAL: { maxUsers: 100,  maxApiCalls: 500_000, maxStorageMb: 20_000 },
  ENTERPRISE:   { maxUsers: 9999, maxApiCalls: 9_999_999, maxStorageMb: 100_000 },
};

async function getSubscription(tenantId) {
  return getOrSet(`tenant:${tenantId}:subscription`, 300, () =>
    prisma.subscription.findUnique({ where: { tenantId } })
  );
}

async function upgradePlan(tenantId, { plan, status }) {
  const limits = PLAN_LIMITS[plan];
  const sub = await prisma.subscription.upsert({
    where: { tenantId },
    create: { tenantId, plan, status: status || 'ACTIVE', ...limits },
    update: { plan, status: status || 'ACTIVE', ...limits },
  });
  await invalidatePattern(`tenant:${tenantId}:subscription`);
  await invalidatePattern(`tenant:${tenantId}:stats`);
  return sub;
}

const router = Router();
router.use(authenticate);

router.get('/', asyncHandler(async (req, res) => {
  const tenantId = req.user.role.name === 'SuperAdmin' && req.query.tenantId
    ? req.query.tenantId : req.tenantId;
  sendSuccess(res, await getSubscription(tenantId));
}));

router.put('/', requireRole('SuperAdmin'), validate(updatePlanSchema), auditLog('subscription.updated', 'Subscription'), asyncHandler(async (req, res) => {
  const tenantId = req.query.tenantId || req.tenantId;
  sendSuccess(res, await upgradePlan(tenantId, req.body), 'Subscription updated');
}));

export default router;
