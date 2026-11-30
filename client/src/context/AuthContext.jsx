import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../services/api';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    let alive = true;
    authApi.me().then((r) => alive && setUser(r.data.user)).catch(() => {}).finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const onExpired = () => { setUser((u) => { if (u) toast.info('Your session ended. Please log in again.'); return null; }); };
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, [toast]);

  const login = useCallback(async (email, password) => { const r = await authApi.login({ email, password }); setUser(r.data.user); return r.data.user; }, []);
  const register = useCallback(async (body) => { const r = await authApi.register(body); setUser(r.data.user); return r.data.user; }, []);
  const logout = useCallback(async () => { try { await authApi.logout(); } finally { setUser(null); } }, []);
  const adoptSession = useCallback((u) => setUser(u), []);

  const value = useMemo(() => ({ user, loading, isAdmin: user?.role === 'admin', login, register, logout, setUser: adoptSession }), [user, loading, login, register, logout, adoptSession]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
