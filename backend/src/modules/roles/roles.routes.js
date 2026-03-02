import { prisma } from '../../config/prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import { asyncHandler } from '../../middleware/errorHandler.js';
import { sendSuccess, sendCreated } from '../../utils/response.js';
import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requireRole } from '../../middleware/authorize.js';
import { auditLog } from '../../middleware/auditLog.js';
import { z } from 'zod';
import { validate } from '../../middleware/validate.js';

// ─── Schemas ────────────────────────────────────────────────────────────────
const createRoleSchema = z.object({
  name: z.string().min(1).max(50),
  description: z.string().optional(),
  permissionIds: z.array(z.string().uuid()).optional(),
});

// ─── Service ────────────────────────────────────────────────────────────────
async function listRoles() {
  return prisma.role.findMany({
    orderBy: { name: 'asc' },
    include: { rolePermissions: { include: { permission: true } } },
  });
}

async function createRole({ name, description, permissionIds = [] }) {
  const existing = await prisma.role.findUnique({ where: { name } });
  if (existing) throw new AppError('Role already exists', 409, 'DUPLICATE_ENTRY');
  return prisma.role.create({
    data: {
      name,
      description,
      rolePermissions: {
        create: permissionIds.map((pid) => ({ permissionId: pid })),
      },
    },
    include: { rolePermissions: { include: { permission: true } } },
  });
}

async function assignPermissions(roleId, permissionIds) {
  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role) throw new AppError('Role not found', 404, 'NOT_FOUND');
  // Replace all permissions
  await prisma.rolePermission.deleteMany({ where: { roleId } });
  await prisma.rolePermission.createMany({
    data: permissionIds.map((pid) => ({ roleId, permissionId: pid })),
    skipDuplicates: true,
  });
  return prisma.role.findUnique({ where: { id: roleId }, include: { rolePermissions: { include: { permission: true } } } });
}

async function listPermissions() {
  return prisma.permission.findMany({ orderBy: { action: 'asc' } });
}

// ─── Router ─────────────────────────────────────────────────────────────────
const router = Router();
router.use(authenticate);

router.get('/', requireRole('SuperAdmin', 'TenantAdmin'), asyncHandler(async (req, res) => {
  sendSuccess(res, await listRoles());
}));

router.post('/', requireRole('SuperAdmin'), validate(createRoleSchema), auditLog('role.created', 'Role'), asyncHandler(async (req, res) => {
  sendCreated(res, await createRole(req.body), 'Role created');
}));

router.put('/:id/permissions', requireRole('SuperAdmin'), auditLog('role.permissions_updated', 'Role'), asyncHandler(async (req, res) => {
  const { permissionIds } = z.object({ permissionIds: z.array(z.string().uuid()) }).parse(req.body);
  sendSuccess(res, await assignPermissions(req.params.id, permissionIds), 'Permissions updated');
}));

router.get('/permissions', requireRole('SuperAdmin', 'TenantAdmin'), asyncHandler(async (req, res) => {
  sendSuccess(res, await listPermissions());
}));

export default router;
