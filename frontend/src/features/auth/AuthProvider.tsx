import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { getMe } from '../../lib/api/auth';
import { registerOnUnauthorized } from '../../lib/api/client';
import { ApiError } from '../../lib/api/errors';
import { clearToken, getToken, setToken } from '../../lib/api/tokenStore';
import type { AuthResponse, User } from '../../lib/api/types';
import { AuthContext, type AuthStatus } from './AuthContext';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const locationRef = useRef(location);

  useEffect(() => {
    locationRef.current = location;
  }, [location]);

  const [status, setStatus] = useState<AuthStatus>(() => (getToken() ? 'loading' : 'signedOut'));
  const [user, setUser] = useState<User | null>(null);
  const [bootError, setBootError] = useState<unknown>(null);
  const [bootAttempt, setBootAttempt] = useState(0);

  const handleUnauthorized = useCallback(() => {
    clearToken();
    queryClient.clear();
    setUser(null);
    setBootError(null);
    setStatus('signedOut');

    const { pathname, search } = locationRef.current;
    if (pathname !== '/login' && pathname !== '/register') {
      const returnTo = `${pathname}${search}`;
      navigate(`/login?returnTo=${encodeURIComponent(returnTo)}`, { replace: true });
    }
  }, [navigate, queryClient]);

  useEffect(() => {
    registerOnUnauthorized(handleUnauthorized);
    return () => registerOnUnauthorized(null);
  }, [handleUnauthorized]);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      return;
    }

    const controller = new AbortController();

    getMe(controller.signal)
      .then((me) => {
        if (controller.signal.aborted) return;
        setUser(me);
        setBootError(null);
        setStatus('signedIn');
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        if (err instanceof ApiError && err.status === 401) {
          clearToken();
          queryClient.clear();
          setUser(null);
          setBootError(null);
          setStatus('signedOut');
          return;
        }
        // NetworkError or 5xx: preserve token and expose Retry
        setBootError(err);
      });

    return () => controller.abort();
  }, [bootAttempt, queryClient]);

  const retryBoot = useCallback(() => {
    if (!getToken()) {
      setUser(null);
      setBootError(null);
      setStatus('signedOut');
      return;
    }
    setBootError(null);
    setStatus('loading');
    setBootAttempt((n) => n + 1);
  }, []);

  const signInSuccess = useCallback((res: AuthResponse) => {
    setToken(res.accessToken);
    setUser(res.user);
    setBootError(null);
    setStatus('signedIn');
  }, []);

  const logout = useCallback(
    (returnTo?: string) => {
      clearToken();
      queryClient.clear();
      setUser(null);
      setBootError(null);
      setStatus('signedOut');
      const target = returnTo ? `/login?returnTo=${encodeURIComponent(returnTo)}` : '/login';
      navigate(target, { replace: true });
    },
    [navigate, queryClient],
  );

  const value = useMemo(
    () => ({
      status,
      user,
      bootError,
      retryBoot,
      signInSuccess,
      logout,
    }),
    [status, user, bootError, retryBoot, signInSuccess, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
