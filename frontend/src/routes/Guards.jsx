import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';

export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}><div className="spinner" /></div>;
  if (!user)   return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}

export function RoleGuard({ roles = [], children, fallback = null }) {
  const { hasRole } = useAuth();
  return hasRole(...roles) ? children : fallback;
}
