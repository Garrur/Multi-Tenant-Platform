import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { AppError } from './errorHandler.js';
import { asyncHandler } from './errorHandler.js';

export const authenticate = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader?.startsWith('Bearer ')) {
    throw new AppError('No token provided', 401, 'UNAUTHORIZED');
  }

  const token = authHeader.split(' ')[1];
  const payload = jwt.verify(token, config.JWT_ACCESS_SECRET); // throws on invalid/expired

  // Fetch fresh user — ensures deactivated users are rejected
  const user = await prisma.user.findFirst({
    where: {
      id: payload.sub,
      tenantId: payload.tenantId,
      deletedAt: null,
    },
    include: {
      role: {
        include: {
          rolePermissions: { include: { permission: true } },
        },
      },
    },
  });

  if (!user || user.status === 'INACTIVE' || user.status === 'SUSPENDED') {
    throw new AppError('Account is not active', 401, 'ACCOUNT_INACTIVE');
  }

  req.user = user;
  req.tenantId = user.tenantId;
  req.userPermissions = user.role.rolePermissions.map((rp) => rp.permission.action);
  next();
});
