import { asyncHandler } from '../../middleware/errorHandler.js';
import { sendSuccess, sendCreated, sendPaginated } from '../../utils/response.js';
import { offsetPagination } from '../../utils/pagination.js';
import * as userService from './users.service.js';

export const list = asyncHandler(async (req, res) => {
  const { skip, take, page, limit } = offsetPagination(req.query);
  const { data, total } = await userService.listUsers(req.tenantId, {
    skip, take, search: req.query.search, status: req.query.status, roleId: req.query.roleId,
  });
  sendPaginated(res, { data, total, page, limit });
});

export const getOne = asyncHandler(async (req, res) => {
  const user = await userService.getUser(req.params.id, req.tenantId);
  sendSuccess(res, user);
});

export const invite = asyncHandler(async (req, res) => {
  const user = await userService.inviteUser(req.body, req.tenantId, req.user.id);
  const { passwordHash, ...safe } = user;
  sendCreated(res, safe, 'User invited successfully');
});

export const updateStatus = asyncHandler(async (req, res) => {
  const user = await userService.updateUserStatus(req.params.id, req.tenantId, req.body.status);
  sendSuccess(res, user, 'User status updated');
});

export const changeRole = asyncHandler(async (req, res) => {
  const user = await userService.changeUserRole(req.params.id, req.tenantId, req.body.roleId);
  sendSuccess(res, user, 'User role updated');
});

export const remove = asyncHandler(async (req, res) => {
  await userService.softDeleteUser(req.params.id, req.tenantId);
  sendSuccess(res, null, 'User removed');
});

export const resetPassword = asyncHandler(async (req, res) => {
  await userService.requestPasswordReset(req.body.email, req.tenantId);
  sendSuccess(res, null, 'If the user exists, a reset email has been sent.');
});
