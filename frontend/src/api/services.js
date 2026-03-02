import client from './client.js';

export const authApi = {
  login:           (data)  => client.post('/auth/login', data),
  register:        (data)  => client.post('/auth/register', data),
  logout:          (token) => client.post('/auth/logout', { refreshToken: token }),
  refresh:         (token) => client.post('/auth/refresh', { refreshToken: token }),
  me:              ()      => client.get('/auth/me'),
  changePassword:  (data)  => client.put('/auth/change-password', data),
};

export const tenantsApi = {
  list:   (params) => client.get('/tenants', { params }),
  get:    (id)     => client.get(`/tenants/${id}`),
  stats:  (id)     => client.get(`/tenants/${id}/stats`),
  update: (id, d)  => client.put(`/tenants/${id}`, d),
  remove: (id)     => client.delete(`/tenants/${id}`),
};

export const usersApi = {
  list:          (params) => client.get('/users', { params }),
  get:           (id)     => client.get(`/users/${id}`),
  invite:        (data)   => client.post('/users/invite', data),
  updateStatus:  (id, status) => client.patch(`/users/${id}/status`, { status }),
  changeRole:    (id, roleId) => client.patch(`/users/${id}/role`, { roleId }),
  remove:        (id)     => client.delete(`/users/${id}`),
  resetPassword: (email)  => client.post('/users/reset-password', { email }),
};

export const rolesApi = {
  list:              ()          => client.get('/roles'),
  create:            (data)      => client.post('/roles', data),
  listPermissions:   ()          => client.get('/roles/permissions'),
  assignPermissions: (id, pids)  => client.put(`/roles/${id}/permissions`, { permissionIds: pids }),
};

export const subscriptionsApi = {
  get:    (tenantId) => client.get('/subscriptions', { params: { tenantId } }),
  update: (tenantId, data) => client.put('/subscriptions', data, { params: { tenantId } }),
};

export const activityLogsApi = {
  list: (params) => client.get('/activity-logs', { params }),
};

export const usageMetricsApi = {
  get:   (params) => client.get('/usage-metrics', { params }),
  track: (metricType, value = 1) => client.post('/usage-metrics/track', { metricType, value }),
};
