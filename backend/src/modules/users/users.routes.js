import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requireRole, requirePermission } from '../../middleware/authorize.js';
import { auditLog } from '../../middleware/auditLog.js';
import { rateLimiter } from '../../middleware/rateLimiter.js';
import { validate } from '../../middleware/validate.js';
import { inviteUserSchema, updateStatusSchema, changeRoleSchema, resetPasswordSchema } from './users.schema.js';
import { list, getOne, invite, updateStatus, changeRole, remove, resetPassword } from './users.controller.js';

const router = Router();
router.use(authenticate, rateLimiter());

router.get('/', requirePermission('users:read'), list);
router.get('/:id', requirePermission('users:read'), getOne);
router.post('/invite', requirePermission('users:write'), validate(inviteUserSchema), auditLog('user.invited', 'User'), invite);
router.patch('/:id/status', requirePermission('users:write'), validate(updateStatusSchema), auditLog('user.status_changed', 'User'), updateStatus);
router.patch('/:id/role', requireRole('TenantAdmin', 'SuperAdmin'), validate(changeRoleSchema), auditLog('user.role_changed', 'User'), changeRole);
router.delete('/:id', requireRole('TenantAdmin', 'SuperAdmin'), auditLog('user.deleted', 'User'), remove);
router.post('/reset-password', requireRole('TenantAdmin', 'SuperAdmin'), validate(resetPasswordSchema), resetPassword);

export default router;
