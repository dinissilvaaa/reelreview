import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AuthContext, type AuthContextValue } from './AuthContext';
import { fetchCurrentUser, loginRequest, registerRequest } from '../api/authApi';
import { clearToken, getStoredToken, storeToken, UNAUTHORIZED_EVENT } from '../api/client';
import type { User } from '../types';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(() => getStoredToken() !== null);

  // On first render: if a token was saved, ask the backend who it belongs to
  useEffect(() => {
    if (!getStoredToken()) return;
    let ignore = false;
    fetchCurrentUser()
      .then((currentUser) => {
        if (!ignore) setUser(currentUser);
      })
      .catch(() => clearToken())
      .finally(() => {
        if (!ignore) setInitializing(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  // Listen for the "unauthorized" event fired by the Axios interceptor (token expired mid-session)
  useEffect(() => {
    const handleUnauthorized = () => {
      clearToken();
      setUser(null);
    };
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { token, user: loggedUser } = await loginRequest(email, password);
    storeToken(token);
    setUser(loggedUser);
  }, []);

  const register = useCallback(async (username: string, email: string, password: string) => {
    const { token, user: newUser } = await registerRequest(username, email, password);
    storeToken(token);
    setUser(newUser);
  }, []);

  // Log out: forget everything locally (JWTs are stateless, so no server call is needed)
  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, isAdmin: user?.role === 'admin', initializing, login, register, logout }),
    [user, initializing, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
