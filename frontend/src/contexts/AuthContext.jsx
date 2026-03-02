import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { authApi } from '../api/services.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]   = useState(null);
  const [loading, setLoading] = useState(true);

  // Rehydrate from localStorage on mount
  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) { setLoading(false); return; }
    authApi.me()
      .then(({ data }) => setUser(data.data))
      .catch(() => {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await authApi.login({ email, password });
    localStorage.setItem('accessToken',  data.data.accessToken);
    localStorage.setItem('refreshToken', data.data.refreshToken);
    setUser(data.data.user);
    return data.data;
  }, []);

  const registerUser = useCallback(async (formData) => {
    const { data } = await authApi.register(formData);
    // After registration, log the user in automatically
    await login(formData.email, formData.password);
    return data.data;
  }, [login]);

  const logout = useCallback(async () => {
    const refresh = localStorage.getItem('refreshToken');
    try { await authApi.logout(refresh); } catch {}
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    setUser(null);
  }, []);

  const hasRole = useCallback((...roles) => roles.includes(user?.role?.name), [user]);
  const hasPermission = useCallback((perm) =>
    user?.role?.rolePermissions?.some((rp) => rp.permission?.action === perm),
    [user]
  );

  return (
    <AuthContext.Provider value={{ user, loading, login, registerUser, logout, hasRole, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
