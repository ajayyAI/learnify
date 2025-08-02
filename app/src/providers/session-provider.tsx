'use client';

import { authClient } from '@/lib/auth/auth-client';
import {
  type ReactNode,
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
  image?: string | null | undefined;
  role: string;
};

interface SessionContextType {
  session: unknown;
  user: SessionUser | undefined;
  isPending: boolean;
  error: Error | null;
  isAuthenticated: boolean;
  refetch: () => void;
}

const SessionContext = createContext<SessionContextType | undefined>(undefined);

/**
 * Provider component that wraps the app and makes session data available
 * throughout the application with proper session expiration handling
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  // biome-ignore lint/suspicious/noExplicitAny: Session data structure is dynamic
  const [sessionData, setSessionData] = useState<any>(null);
  const [isPending, setIsPending] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchSession = async (forceRefresh = false) => {
    try {
      setIsPending(true);
      setError(null);

      const session = await authClient.getSession({
        query: forceRefresh ? { disableCookieCache: true } : undefined,
      });

      if (!session?.data?.user && sessionData?.user) {
        setSessionData(null);
        if (typeof window !== 'undefined') {
          localStorage.removeItem('auth-session');
          sessionStorage.removeItem('auth-session');
        }
      } else {
        setSessionData(session?.data || null);
      }
    } catch (err) {
      setError(err as Error);
      setSessionData(null);
      if (typeof window !== 'undefined') {
        localStorage.removeItem('auth-session');
        sessionStorage.removeItem('auth-session');
      }
    } finally {
      setIsPending(false);
    }
  };

  // Initial session fetch
  // biome-ignore lint/correctness/useExhaustiveDependencies: fetchSession is stable and doesn't need to be in deps
  useEffect(() => {
    fetchSession();
  }, []);

  // Periodic session validation (every 30 seconds)
  // biome-ignore lint/correctness/useExhaustiveDependencies: fetchSession is stable and doesn't need to be in deps
  useEffect(() => {
    const interval = setInterval(() => {
      // Only check if we think we have a session
      if (sessionData?.user) {
        fetchSession(true); // Force refresh to validate against server
      }
    }, 30000); // 2 minutes

    return () => clearInterval(interval);
  }, [sessionData?.user]);

  // Listen for focus events to refresh session
  // biome-ignore lint/correctness/useExhaustiveDependencies: fetchSession is stable and doesn't need to be in deps
  useEffect(() => {
    const handleFocus = () => {
      if (sessionData?.user) {
        fetchSession(true);
      }
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [sessionData?.user]);

  const refetch = () => {
    fetchSession(true);
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: refetch is stable and doesn't need to be in deps
  const sessionValue = useMemo(
    () => ({
      session: sessionData?.session,
      user: sessionData?.user as SessionUser | undefined,
      isPending,
      error,
      isAuthenticated: !!sessionData?.user,
      refetch,
    }),
    [sessionData?.session, sessionData?.user, isPending, error]
  );

  return (
    <SessionContext.Provider value={sessionValue}>
      {children}
    </SessionContext.Provider>
  );
}

/**
 * Hook that provides access to the session context with proper error handling
 * @returns The session context value
 */
export function useSessionContext(): SessionContextType {
  const context = useContext(SessionContext);

  if (context === undefined) {
    throw new Error('useSessionContext must be used within a SessionProvider');
  }

  return context;
}
