import { useEffect, useState } from 'react';
import { subscriptionsApi } from '../api/services.js';
import { CreditCard, Zap, Users, HardDrive } from 'lucide-react';

const PLANS = {
  FREE:         { label: 'Free', color: '#94a3b8' },
  STARTER:      { label: 'Starter', color: '#22d3ee' },
  PROFESSIONAL: { label: 'Professional', color: '#6366f1' },
  ENTERPRISE:   { label: 'Enterprise', color: '#a78bfa' },
};

function UsageBar({ label, used, max, icon: Icon, color }) {
  const pct = max > 0 ? Math.min((used / max) * 100, 100) : 0;
  const danger = pct > 85;
  return (
    <div style={{ marginBottom: 20 }}>
      <div className="flex justify-between mb-2" style={{ marginBottom: 6 }}>
        <span className="flex items-center gap-2 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          <Icon size={14} color={color} /> {label}
        </span>
        <span className="text-sm font-semibold">{used?.toLocaleString() || 0} / {max?.toLocaleString()}</span>
      </div>
      <div style={{ height: 8, borderRadius: 99, background: 'var(--color-surface-3)', overflow: 'hidden' }}>
        <div style={{
          height: '100%', width: `${pct}%`, borderRadius: 99,
          background: danger ? 'var(--color-danger)' : color,
          transition: 'width 0.5s ease',
        }} />
      </div>
      <div style={{ fontSize: 11, color: 'var(--color-text-dim)', marginTop: 4 }}>{pct.toFixed(1)}% used</div>
    </div>
  );
}

export default function SubscriptionsPage() {
  const [sub, setSub]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    subscriptionsApi.get()
      .then(({ data }) => setSub(data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ textAlign: 'center', padding: 60 }}><span className="spinner" /></div>;

  const plan = PLANS[sub?.plan] || PLANS.FREE;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Subscription</h2>
          <p>Manage your plan and usage limits.</p>
        </div>
        <span className="badge badge-plan"><CreditCard size={12} /> {plan.label} Plan</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Plan card */}
        <div className="card" style={{ gridColumn: '1/-1', display: 'flex', alignItems: 'center', gap: 20, borderColor: plan.color + '40' }}>
          <div style={{ width: 56, height: 56, borderRadius: 12, background: plan.color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Zap size={24} color={plan.color} />
          </div>
          <div>
            <div style={{ fontSize: 22, fontWeight: 800 }}>{plan.label} Plan</div>
            <div className="text-muted text-sm">Status: <strong style={{ color: sub?.status === 'ACTIVE' ? 'var(--color-success)' : 'var(--color-warning)' }}>{sub?.status}</strong>
              {sub?.trialEndsAt && ` · Trial ends ${new Date(sub.trialEndsAt).toLocaleDateString()}`}
            </div>
          </div>
        </div>

        {/* Usage bars */}
        <div className="card" style={{ gridColumn: '1/-1' }}>
          <div className="card-title" style={{ marginBottom: 20, fontSize: 15, fontWeight: 600 }}>Usage Overview</div>
          <UsageBar label="User Seats"  used={sub?.usedUsers ?? 0}      max={sub?.maxUsers}     icon={Users}     color="#6366f1" />
          <UsageBar label="API Calls"   used={sub?.usedApiCalls ?? 0}   max={sub?.maxApiCalls}  icon={Zap}       color="#22d3ee" />
          <UsageBar label="Storage (MB)" used={sub?.usedStorageMb ?? 0} max={sub?.maxStorageMb} icon={HardDrive} color="#a78bfa" />
        </div>
      </div>

      {sub?.plan !== 'ENTERPRISE' && (
        <div className="card mt-4" style={{ textAlign: 'center', borderStyle: 'dashed' }}>
          <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Upgrade for More</div>
          <p className="text-muted text-sm" style={{ marginBottom: 16 }}>
            Need more users, API calls, or storage? Upgrade your plan anytime.
          </p>
          <button className="btn btn-primary">Contact Sales to Upgrade</button>
        </div>
      )}
    </div>
  );
}
