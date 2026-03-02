import { useEffect, useState } from 'react';
import { tenantsApi } from '../api/services.js';
import { usePagination } from '../hooks/index.js';
import { Building2, Search } from 'lucide-react';

const PLAN_COLORS = {
  FREE: '#94a3b8', STARTER: '#22d3ee', PROFESSIONAL: '#6366f1', ENTERPRISE: '#a78bfa',
};

export default function TenantsPage() {
  const { page, limit, setPage, params } = usePagination(15);
  const [tenants, setTenants] = useState([]);
  const [total, setTotal]     = useState(0);
  const [search, setSearch]   = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    tenantsApi.list({ ...params, search })
      .then(({ data }) => { setTenants(data.data); setTotal(data.pagination.total); })
      .finally(() => setLoading(false));
  }, [page, search]);

  const totalPages = Math.ceil(total / limit);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Tenants</h2>
          <p>{total} organizations on the platform</p>
        </div>
      </div>

      <div className="table-wrap">
        <div className="table-header">
          <div className="search-wrap">
            <Search size={14} />
            <input className="input" placeholder="Search tenants..." value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          </div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: 'center' }}><span className="spinner" /></div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Tenant</th>
                <th>Slug</th>
                <th>Plan</th>
                <th>Users</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {tenants.map((t) => (
                <tr key={t.id}>
                  <td style={{ fontWeight: 600 }}>
                    <div className="flex items-center gap-2">
                      <div style={{ width: 28, height: 28, borderRadius: 6, background: 'var(--color-surface-3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Building2 size={13} color="var(--color-text-muted)" />
                      </div>
                      {t.name}
                    </div>
                  </td>
                  <td><code style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>{t.slug}</code></td>
                  <td>
                    <span className="badge" style={{ background: `${PLAN_COLORS[t.subscriptions?.[0]?.plan] || '#94a3b8'}18`, color: PLAN_COLORS[t.subscriptions?.[0]?.plan] || '#94a3b8' }}>
                      {t.subscriptions?.[0]?.plan || 'FREE'}
                    </span>
                  </td>
                  <td className="text-muted">{t._count?.users ?? 0}</td>
                  <td>
                    <span className={`badge ${t.isActive ? 'badge-active' : 'badge-inactive'}`}>
                      {t.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="text-muted text-sm">{new Date(t.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
              {tenants.length === 0 && <tr><td colSpan={6} className="empty-state">No tenants found</td></tr>}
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
    </div>
  );
}
