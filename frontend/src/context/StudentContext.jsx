import { useEffect, useState, useCallback } from 'react';
import { api } from '../services/api';
import { StudentContext } from './useStudent';

export function StudentProvider({ children }) {
  const [authState, setAuthState] = useState({
    loadingAuth: true,
    user: null,
  });

  const refreshAuth = useCallback(async () => {
    try {
      const data = await api.getMe();
      setAuthState({
        loadingAuth: false,
        user: data?.authenticated ? data.user : null,
      });
    } catch {
      setAuthState({ loadingAuth: false, user: null });
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await api.getMe();
        if (!active) return;
        setAuthState({
          loadingAuth: false,
          user: data?.authenticated ? data.user : null,
        });
      } catch {
        if (active) {
          setAuthState({ loadingAuth: false, user: null });
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await api.login(credentials);
    setAuthState({ loadingAuth: false, user: data.user });
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await api.register(payload);
    setAuthState({ loadingAuth: false, user: data.user });
    return data.user;
  }, []);

  const loginAsGuest = useCallback(async () => {
    const data = await api.loginAsGuest();
    setAuthState({ loadingAuth: false, user: data.user });
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      setAuthState({ loadingAuth: false, user: null });
    }
  }, []);

  const updateProfile = useCallback(async (name) => {
    const data = await api.updateProfile(name);
    if (data?.user) {
      setAuthState((prev) => ({ ...prev, user: data.user }));
    }
    return data?.user;
  }, []);

  const user = authState.user;

  return (
    <StudentContext.Provider
      value={{
        user,
        authenticated: Boolean(user),
        loadingAuth: authState.loadingAuth,
        studentId: user?.id || null,
        activeStudent: user,
        students: user ? [user] : [],
        login,
        register,
        loginAsGuest,
        logout,
        updateProfile,
        refreshAuth,
      }}
    >
      {children}
    </StudentContext.Provider>
  );
}
