import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, clearToken, getToken, setToken } from '../api/client.js';
import { getRoleLevel } from '../utils/roles.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const hydrate = useCallback(async () => {
    const existingToken = getToken();
    if (!existingToken) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const data = await api.get('/auth/me');
      setUser(data.user || null);
    } catch {
      clearToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    const onUnauthorized = () => {
      clearToken();
      setUser(null);
    };
    window.addEventListener('padp:unauthorized', onUnauthorized);
    return () => window.removeEventListener('padp:unauthorized', onUnauthorized);
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await api.post('/auth/login', { email, password });
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  const roleLevel = useMemo(() => getRoleLevel(user), [user]);

  const hasRole = useCallback(
    (...roles) => {
      if (!user) return false;
      if (roles.includes(user.role)) return true;
      const targetLevels = roles.map((r) => getRoleLevel(r)).filter((l) => l !== null);
      return roleLevel !== null && targetLevels.includes(roleLevel);
    },
    [user, roleLevel],
  );

  const hasLevel = useCallback(
    (...levels) => roleLevel !== null && levels.includes(roleLevel),
    [roleLevel],
  );

  const value = useMemo(
    () => ({
      user,
      roleLevel,
      loading,
      login,
      logout,
      hasRole,
      hasLevel,
    }),
    [user, roleLevel, loading, login, logout, hasRole, hasLevel],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
