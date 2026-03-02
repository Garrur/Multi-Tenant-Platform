import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext.jsx';
import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import { ProtectedRoute, RoleGuard } from './routes/Guards.jsx';
import { AppLayout } from './layouts/AppLayout.jsx';
import LoginPage          from './pages/LoginPage.jsx';
import DashboardPage      from './pages/DashboardPage.jsx';
import UsersPage          from './pages/UsersPage.jsx';
import TenantsPage        from './pages/TenantsPage.jsx';
import SubscriptionsPage  from './pages/SubscriptionsPage.jsx';
import ActivityLogsPage   from './pages/ActivityLogsPage.jsx';
import AnalyticsPage      from './pages/AnalyticsPage.jsx';
import LandingPage        from './pages/LandingPage.jsx';
import DocsPage           from './pages/DocsPage.jsx';
import RegisterPage       from './pages/RegisterPage.jsx';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/docs" element={<DocsPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route
              path="/app"
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard"     element={<DashboardPage />} />
              <Route path="users"         element={<UsersPage />} />
              <Route path="tenants"       element={
                <RoleGuard roles={['SuperAdmin']} fallback={<Navigate to="/dashboard" replace />}>
                  <TenantsPage />
                </RoleGuard>
              } />
              <Route path="subscriptions" element={<SubscriptionsPage />} />
              <Route path="activity-logs" element={<ActivityLogsPage />} />
              <Route path="analytics"     element={<AnalyticsPage />} />
            </Route>

            {/* 404 catch-all */}
            <Route path="*" element={<Navigate to="/app/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
