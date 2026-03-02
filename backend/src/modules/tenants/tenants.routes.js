import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requireRole } from '../../middleware/authorize.js';
import { auditLog } from '../../middleware/auditLog.js';
import { rateLimiter } from '../../middleware/rateLimiter.js';
import { list, getOne, update, remove, stats } from './tenants.controller.js';

const router = Router();

// All tenant routes require authentication
router.use(authenticate);

router.get('/', requireRole('SuperAdmin'), rateLimiter(), list);
router.get('/:id', requireRole('SuperAdmin', 'TenantAdmin'), rateLimiter(), getOne);
router.get('/:id/stats', rateLimiter(), stats);
router.put('/:id', requireRole('SuperAdmin'), auditLog('tenant.updated', 'Tenant'), rateLimiter(), update);
router.delete('/:id', requireRole('SuperAdmin'), auditLog('tenant.deleted', 'Tenant'), rateLimiter(), remove);

export default router;
