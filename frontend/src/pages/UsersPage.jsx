import { useEffect, useState, useOptimistic } from 'react';
import { usersApi, rolesApi } from '../api/services.js';
import { usePagination, useToast, useDisclosure } from '../hooks/index.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { UserPlus, Search, MoreHorizontal, Mail, Shield } from 'lucide-react';

const STATUS_BADGE = {
  ACTIVE:    'badge-active',
  INACTIVE:  'badge-inactive',
  INVITED:   'badge-invited',
  SUSPENDED: 'badge-suspended',
};

function InviteModal({ roles, onClose, onInvited }) {
  const [form, setForm] = useState({ email: '', firstName: '', lastName: '', roleId: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  const handle = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await usersApi.invite(form);
      onInvited(data.data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Invite failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <h3 className="modal-title">Invite User</h3>
        {error && <div className="login-error mb-4">{error}</div>}
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">First Name</label>
              <input name="firstName" className="input" required value={form.firstName} onChange={handle} />
            </div>
            <div className="form-group">
              <label className="form-label">Last Name</label>
              <input name="lastName" className="input" required value={form.lastName} onChange={handle} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input type="email" name="email" className="input" required value={form.email} onChange={handle} />
          </div>
          <div className="form-group">
            <label className="form-label">Role</label>
            <select name="roleId" className="input select" required value={form.roleId} onChange={handle}>
              <option value="">Select role...</option>
              {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <span className="spinner" style={{ width: 14, height: 14 }} /> : <><UserPlus size={14} /> Send Invite</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function UsersPage() {
  const { hasRole } = useAuth();
  const { page, limit, setPage, params } = usePagination(20);
  const { toast, show }   = useToast();
  const modal             = useDisclosure();

  const [users, setUsers]     = useState([]);
  const [total, setTotal]     = useState(0);
  const [roles, setRoles]     = useState([]);
  const [search, setSearch]   = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await usersApi.list({ ...params, search });
      setUsers(data.data);
      setTotal(data.pagination.total);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [page, search]);
  useEffect(() => { rolesApi.list().then(({ data }) => setRoles(data.data)); }, []);

  // Optimistic status toggle
  const toggleStatus = async (userId, currentStatus) => {
    const next = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    // Optimistic update
    setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, status: next } : u));
    try {
      await usersApi.updateStatus(userId, next);
      show(`User ${next === 'ACTIVE' ? 'activated' : 'deactivated'}`);
    } catch {
      setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, status: currentStatus } : u));
      show('Status update failed', 'error');
    }
  };

  const handleInvited = (user) => {
    setUsers((prev) => [user, ...prev]);
    setTotal((t) => t + 1);
    show('Invite sent!');
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}

      <div className="page-header">
        <div>
          <h2>Users</h2>
          <p>{total?.toLocaleString()} members in this workspace</p>
        </div>
        {hasRole('TenantAdmin', 'Manager', 'SuperAdmin') && (
          <button className="btn btn-primary" onClick={modal.open}>
            <UserPlus size={15} /> Invite User
          </button>
        )}
      </div>

      <div className="table-wrap">
        <div className="table-header">
          <div className="search-wrap">
            <Search size={14} />
            <input
              className="input"
              placeholder="Search users..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: 'center' }}><span className="spinner" /></div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Last Login</th>
                {hasRole('TenantAdmin', 'SuperAdmin') && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td style={{ fontWeight: 500 }}>{u.firstName} {u.lastName}</td>
                  <td className="text-muted text-sm">{u.email}</td>
                  <td><span className="badge badge-primary">{u.role?.name}</span></td>
                  <td><span className={`badge ${STATUS_BADGE[u.status] || 'badge-inactive'}`}>{u.status}</span></td>
                  <td className="text-muted text-sm">{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString() : 'Never'}</td>
                  {hasRole('TenantAdmin', 'SuperAdmin') && (
                    <td>
                      <button
                        className={`btn btn-sm ${u.status === 'ACTIVE' ? 'btn-danger' : 'btn-outline'}`}
                        onClick={() => toggleStatus(u.id, u.status)}
                      >
                        {u.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
              {users.length === 0 && (
                <tr><td colSpan={6} className="empty-state">No users found</td></tr>
              )}
            </tbody>
          </table>
        )}

        <div className="table-footer">
          <span className="page-info">Page {page} of {totalPages || 1}</span>
          <div className="pagination">
            <button className="page-btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>‹</button>
            <button className="page-btn" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>›</button>
          </div>
        </div>
      </div>

      {modal.isOpen && (
        <InviteModal roles={roles} onClose={modal.close} onInvited={handleInvited} />
      )}
    </div>
  );
}
