import { AppError } from './errorHandler.js';

/**
 * requireRole('SuperAdmin', 'TenantAdmin') — user must have one of these roles
 */
export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) throw new AppError('Not authenticated', 401, 'UNAUTHORIZED');
  if (!roles.includes(req.user.role.name)) {
    throw new AppError(
      `Requires one of roles: ${roles.join(', ')}`,
      403,
      'FORBIDDEN'
    );
  }
  next();
};

/**
 * requirePermission('users:write') — user must have this specific permission
 */
export const requirePermission = (...permissions) => (req, res, next) => {
  if (!req.user) throw new AppError('Not authenticated', 401, 'UNAUTHORIZED');
  const hasAll = permissions.every((p) => req.userPermissions?.includes(p));
  if (!hasAll) {
    throw new AppError(
      `Missing required permissions: ${permissions.join(', ')}`,
      403,
      'FORBIDDEN'
    );
  }
  next();
};

/**
 * requireSameTenant — ensures users can only act within their own tenant.
 * Reads tenantId from req.params.tenantId and compares with req.tenantId.
 * SuperAdmins bypass this check.
 */
export const requireSameTenant = (req, res, next) => {
  if (req.user?.role?.name === 'SuperAdmin') return next();
  const targetTenantId = req.params.tenantId;
  if (targetTenantId && targetTenantId !== req.tenantId) {
    throw new AppError('Access denied to this tenant', 403, 'TENANT_MISMATCH');
  }
  next();
};
