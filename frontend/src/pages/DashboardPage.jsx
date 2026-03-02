import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { tenantsApi, usersApi } from '../api/services.js';
import { Users, Building2, Activity, TrendingUp } from 'lucide-react';

function StatCard({ icon: Icon, label, value, color, sub }) {
  return (
    <div className="card" style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
      <div style={{
        width: 44, height: 44, borderRadius: 'var(--radius-md)',
        background: `${color}18`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0,
      }}>
        <Icon size={20} color={color} />
      </div>
      <div>
        <div className="card-title">{label}</div>
        <div className="card-value">{value ?? <span className="spinner" />}</div>
        {sub && <div className="card-sub">{sub}</div>}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user, hasRole } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState(null);

  useEffect(() => {
    // Tenant stats
    if (hasRole('TenantAdmin', 'SuperAdmin') && user?.tenantId) {
      tenantsApi.stats(user.tenantId)
        .then(({ data }) => setStats(data.data))
        .catch(console.error);
    }
    usersApi.list({ limit: 5 })
      .then(({ data }) => setUsers(data))
      .catch(console.error);
  }, [user]);

  const sub = stats?.subscription;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Welcome back, {user?.firstName} 👋</h2>
          <p>Here's what's happening in your workspace today.</p>
        </div>
        {sub && (
          <span className="badge badge-plan">
            {sub.plan} Plan
          </span>
        )}
      </div>

      <div className="stat-grid mb-4">
        <StatCard
          icon={Users}
          label="Total Users"
          value={stats?.userCount?.toLocaleString() ?? '—'}
          color="#6366f1"
          sub={sub ? `${stats?.userCount} / ${sub.maxUsers} seats` : undefined}
        />
        <StatCard
          icon={Activity}
          label="API Calls (today)"
          value={stats?.todayUsage?.find(m => m.metricType === 'API_CALL')?.value?.toLocaleString() ?? '0'}
          color="#22d3ee"
          sub={sub ? `Limit: ${sub.maxApiCalls?.toLocaleString()}` : undefined}
        />
        <StatCard
          icon={TrendingUp}
          label="Plan"
          value={sub?.plan ?? '—'}
          color="#a78bfa"
          sub={sub ? `Status: ${sub.status}` : undefined}
        />
        <StatCard
          icon={Building2}
          label="Tenant"
          value={user?.tenant?.name ?? user?.tenantId?.slice(0, 8)}
          color="#34d399"
          sub={user?.tenant?.slug}
        />
      </div>

      {/* Recent activity */}
      {stats?.recentLogs?.length > 0 && (
        <div className="table-wrap mt-4">
          <div className="table-header">
            <span style={{ fontWeight: 600, fontSize: 14 }}>Recent Activity</span>
          </div>
          <table>
            <thead>
              <tr>
                <th>Action</th>
                <th>Resource</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {stats.recentLogs.map((log) => (
                <tr key={log.id}>
                  <td><code style={{ fontSize: 12 }}>{log.action}</code></td>
                  <td className="text-muted text-sm">{log.resource}</td>
                  <td className="text-muted text-sm">{new Date(log.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
