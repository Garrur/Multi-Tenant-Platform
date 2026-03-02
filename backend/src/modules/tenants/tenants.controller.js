import { asyncHandler } from '../../middleware/errorHandler.js';
import { sendSuccess, sendPaginated } from '../../utils/response.js';
import { offsetPagination } from '../../utils/pagination.js';
import * as tenantService from './tenants.service.js';

export const list = asyncHandler(async (req, res) => {
  const { skip, take, page, limit } = offsetPagination(req.query);
  const { data, total } = await tenantService.listTenants({ page, limit, skip, search: req.query.search });
  sendPaginated(res, { data, total, page, limit });
});

export const getOne = asyncHandler(async (req, res) => {
  const tenant = await tenantService.getTenant(req.params.id);
  sendSuccess(res, tenant);
});

export const update = asyncHandler(async (req, res) => {
  const tenant = await tenantService.updateTenant(req.params.id, req.body);
  sendSuccess(res, tenant, 'Tenant updated');
});

export const remove = asyncHandler(async (req, res) => {
  await tenantService.softDeleteTenant(req.params.id);
  sendSuccess(res, null, 'Tenant deactivated');
});

export const stats = asyncHandler(async (req, res) => {
  const data = await tenantService.getTenantStats(req.params.id || req.tenantId);
  sendSuccess(res, data);
});
