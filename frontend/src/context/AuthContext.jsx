import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('sra_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('sra_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('sra_token')));
  const skipNextRefreshRef = useRef(false);

  const logout = useCallback(() => {
    localStorage.removeItem('sra_token');
    localStorage.removeItem('sra_user');
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const currentToken = localStorage.getItem('sra_token');
    if (!currentToken) {
      setLoading(false);
      return null;
    }
    try {
      const res = await api.get('/auth/me');
      const freshUser = res.data.data.user;
      setUser(freshUser);
      localStorage.setItem('sra_user', JSON.stringify(freshUser));
      return res.data.data;
    } catch {
      logout();
      return null;
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    if (skipNextRefreshRef.current) {
      skipNextRefreshRef.current = false;
      setLoading(false);
      return;
    }
    refreshUser();
  }, [token, refreshUser]);

  useEffect(() => {
    const handler = () => logout();
    window.addEventListener('auth:expired', handler);
    return () => window.removeEventListener('auth:expired', handler);
  }, [logout]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const { token: newToken, user: newUser } = res.data.data;
    localStorage.setItem('sra_token', newToken);
    localStorage.setItem('sra_user', JSON.stringify(newUser));
    skipNextRefreshRef.current = true;
    setToken(newToken);
    setUser(newUser);
    setLoading(false);
    return newUser;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    const { token: newToken, user: newUser } = res.data.data;
    localStorage.setItem('sra_token', newToken);
    localStorage.setItem('sra_user', JSON.stringify(newUser));
    skipNextRefreshRef.current = true;
    setToken(newToken);
    setUser(newUser);
    setLoading(false);
    return newUser;
  };

  const updateUserLocal = (partial) => {
    setUser((prev) => {
      const next = { ...prev, ...partial };
      localStorage.setItem('sra_user', JSON.stringify(next));
      return next;
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout,
        refreshUser,
        updateUserLocal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
