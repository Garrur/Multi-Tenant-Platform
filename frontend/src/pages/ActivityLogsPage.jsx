import { useEffect, useState } from 'react';
import { activityLogsApi } from '../api/services.js';

export default function ActivityLogsPage() {
  const [logs, setLogs]         = useState([]);
  const [cursor, setCursor]     = useState(null);
  const [hasPrev, setHasPrev]   = useState(false);
  const [loading, setLoading]   = useState(true);
  const [cursors, setCursors]   = useState([]); // cursor history stack
  const [search, setSearch]     = useState('');
  const LIMIT = 25;

  const load = async (cursorVal = null) => {
    setLoading(true);
    try {
      const params = { limit: LIMIT, ...(cursorVal ? { cursor: cursorVal } : {}), ...(search ? { action: search } : {}) };
      const { data } = await activityLogsApi.list(params);
      setLogs(data.data);
      setCursor(data.pagination.nextCursor);
    } finally { setLoading(false); }
  };

  useEffect(() => { setCursors([]); load(null); }, [search]);

  const nextPage = () => {
    if (!cursor) return;
    setCursors((p) => [...p, cursor]);
    load(cursor);
    setHasPrev(true);
  };

  const prevPage = () => {
    const stack = [...cursors];
    stack.pop(); // remove current
    const prev = stack[stack.length - 1] || null;
    setCursors(stack);
    load(prev);
    setHasPrev(stack.length > 0);
  };

  const ACTION_COLOR = {
    'user.invited': '#22d3ee',
    'user.deleted': '#f87171',
    'tenant.updated': '#a78bfa',
    'user.status_changed': '#fbbf24',
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Activity Logs</h2>
          <p>Audit trail of all actions in your workspace.</p>
        </div>
      </div>

      <div className="table-wrap">
        <div className="table-header">
          <input className="input" style={{ width: 240 }} placeholder="Filter by action..." value={search}
            onChange={(e) => setSearch(e.target.value)} />
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: 'center' }}><span className="spinner" /></div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Action</th>
                <th>Resource</th>
                <th>User</th>
                <th>IP</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td>
                    <code style={{ fontSize: 12, color: ACTION_COLOR[log.action] || 'var(--color-secondary)' }}>
                      {log.action}
                    </code>
                  </td>
                  <td className="text-sm text-muted">{log.resource} {log.resourceId && <span style={{ opacity: 0.5 }}>·{log.resourceId.slice(0, 8)}</span>}</td>
                  <td className="text-sm">
                    {log.user ? `${log.user.firstName} ${log.user.lastName}` : <span className="text-muted">System</span>}
                  </td>
                  <td className="text-sm text-muted">{log.ipAddress || '—'}</td>
                  <td className="text-sm text-muted">{new Date(log.createdAt).toLocaleString()}</td>
                </tr>
              ))}
              {logs.length === 0 && <tr><td colSpan={5} className="empty-state">No logs found</td></tr>}
            </tbody>
          </table>
        )}

        <div className="table-footer">
          <span className="page-info text-sm">Cursor-based pagination · {LIMIT} per page</span>
          <div className="pagination">
            <button className="page-btn" disabled={!hasPrev} onClick={prevPage}>‹ Prev</button>
            <button className="page-btn" disabled={!cursor} onClick={nextPage}>Next ›</button>
          </div>
        </div>
      </div>
    </div>
  );
}
