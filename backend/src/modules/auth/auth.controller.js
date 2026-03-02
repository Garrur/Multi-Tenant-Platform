import {
  registerTenant,
  loginUser,
  refreshAccessToken,
  revokeRefreshToken,
} from './auth.service.js';
import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../middleware/errorHandler.js';
import { sendSuccess, sendCreated } from '../../utils/response.js';

export const register = asyncHandler(async (req, res) => {
  const { tenant, user } = await registerTenant(req.body);
  const { passwordHash, ...safeUser } = user;
  sendCreated(res, { tenant, user: safeUser }, 'Tenant registered successfully');
});

export const login = asyncHandler(async (req, res) => {
  const meta = {
    userAgent: req.headers['user-agent'],
    ipAddress: req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress,
  };
  const result = await loginUser(req.body, meta);
  sendSuccess(res, result, 'Login successful');
});

export const refresh = asyncHandler(async (req, res) => {
  const tokens = await refreshAccessToken(req.body.refreshToken);
  sendSuccess(res, tokens, 'Tokens refreshed');
});

export const logout = asyncHandler(async (req, res) => {
  await revokeRefreshToken(req.body.refreshToken);
  sendSuccess(res, null, 'Logged out successfully');
});

export const getMe = asyncHandler(async (req, res) => {
  const { passwordHash, ...safeUser } = req.user;
  sendSuccess(res, safeUser);
});

export const changePassword = asyncHandler(async (req, res) => {
  const bcrypt = await import('bcryptjs');
  const { currentPassword, newPassword } = req.body;
  const valid = await bcrypt.default.compare(currentPassword, req.user.passwordHash);
  if (!valid) {
    const { AppError } = await import('../../middleware/errorHandler.js');
    throw new AppError('Current password is incorrect', 400, 'INVALID_PASSWORD');
  }
  const newHash = await bcrypt.default.hash(newPassword, 12);
  await prisma.user.update({ where: { id: req.user.id }, data: { passwordHash: newHash } });

  // Revoke all sessions on password change
  const { revokeAllUserTokens } = await import('./auth.service.js');
  await revokeAllUserTokens(req.user.id);

  sendSuccess(res, null, 'Password changed. Please log in again.');
});
