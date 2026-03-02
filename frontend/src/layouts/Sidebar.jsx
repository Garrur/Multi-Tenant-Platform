import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import { RoleGuard } from '../routes/Guards.jsx';
import {
  LayoutDashboard, Users, Building2, CreditCard,
  ScrollText, BarChart3, LogOut, Settings,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/app/dashboard',     icon: LayoutDashboard, label: 'Dashboard',      roles: [] },
  { to: '/app/users',         icon: Users,           label: 'Users',          roles: [] },
  { to: '/app/tenants',       icon: Building2,        label: 'Tenants',        roles: ['SuperAdmin'] },
  { to: '/app/subscriptions', icon: CreditCard,       label: 'Subscription',   roles: [] },
  { to: '/app/activity-logs', icon: ScrollText,       label: 'Activity Logs',  roles: [] },
  { to: '/app/analytics',     icon: BarChart3,        label: 'Analytics',      roles: [] },
];

export function Sidebar() {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();

  const initials = user
    ? `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase()
    : '?';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <h1>⬡ NexusSaaS</h1>
        <p>Multi-Tenant Platform</p>
      </div>

      <nav style={{ flex: 1 }}>
        <p className="nav-section-label">Navigation</p>
        {NAV_ITEMS.map(({ to, icon: Icon, label, roles }) => {
          if (roles.length && !hasRole(...roles)) return null;
          return (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon size={16} />
              {label}
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="user-pill">
          <div className="user-avatar">{initials}</div>
          <div className="user-info">
            <div className="name">{user?.firstName} {user?.lastName}</div>
            <div className="role-badge">{user?.role?.name}</div>
          </div>
          <button className="btn-icon btn-outline" onClick={handleLogout} title="Logout">
            <LogOut size={14} />
          </button>
        </div>
      </div>
    </aside>
  );
}
