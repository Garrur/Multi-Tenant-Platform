import { useEffect, useState } from 'react';
import { usageMetricsApi } from '../api/services.js';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar, Legend,
} from 'recharts';

const METRIC_COLORS = {
  API_CALL:     '#6366f1',
  FEATURE_USE:  '#22d3ee',
  USER_SEAT:    '#a78bfa',
};

const FORMAT = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

export default function AnalyticsPage() {
  const [data, setData]   = useState(null);
  const [days, setDays]   = useState(30);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    usageMetricsApi.get({ days })
      .then(({ data: res }) => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [days]);

  // Pivot flat records into chart-ready format [{date, API_CALL, FEATURE_USE, USER_SEAT}]
  const chartData = (() => {
    if (!data?.raw) return [];
    const map = {};
    data.raw.forEach((m) => {
      const d = FORMAT(m.date);
      if (!map[d]) map[d] = { date: d };
      map[d][m.metricType] = m.value;
    });
    return Object.values(map).sort((a, b) => new Date(a.date) - new Date(b.date));
  })();

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Usage Analytics</h2>
          <p>Historical usage trends for your workspace.</p>
        </div>
        <select className="input select" style={{ width: 140 }} value={days}
          onChange={(e) => setDays(Number(e.target.value))}>
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
        </select>
      </div>

      {/* Summary stat cards */}
      {data?.summary && (
        <div className="stat-grid mb-4">
          {Object.entries(data.summary).map(([type, info]) => (
            <div key={type} className="card">
              <div className="card-title" style={{ color: METRIC_COLORS[type] }}>{type.replace('_', ' ')}</div>
              <div className="card-value" style={{ color: METRIC_COLORS[type] }}>
                {info.total?.toLocaleString()}
              </div>
              <div className="card-sub">Total for period</div>
            </div>
          ))}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: 60 }}><span className="spinner" /></div>
      ) : (
        <>
          <div className="chart-card mb-4">
            <div className="chart-title">API Calls Over Time</div>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="gAPI" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <Tooltip contentStyle={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', borderRadius: 8, color: 'var(--color-text)' }} />
                <Area type="monotone" dataKey="API_CALL" stroke="#6366f1" fill="url(#gAPI)" strokeWidth={2} dot={false} name="API Calls" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-card">
            <div className="chart-title">Feature Usage vs User Seats</div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <Tooltip contentStyle={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', borderRadius: 8, color: 'var(--color-text)' }} />
                <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
                <Bar dataKey="FEATURE_USE" fill="#22d3ee" radius={[4,4,0,0]} name="Feature Use" />
                <Bar dataKey="USER_SEAT"   fill="#a78bfa" radius={[4,4,0,0]} name="User Seats" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}
