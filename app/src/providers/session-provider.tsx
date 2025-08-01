'use client';

import { useSession as useAuthSession } from '@/lib/auth/auth-client';
import { type ReactNode, createContext, useContext, useMemo } from 'react';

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
 * throughout the application with optimized rendering
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const { data, error, isPending, refetch } = useAuthSession();

  const sessionValue = useMemo(
    () => ({
      session: data?.session,
      user: data?.user as SessionUser | undefined,
      isPending,
      error,
      isAuthenticated: !!data?.user,
      refetch, // Expose refetch for manual session refresh
    }),
    [data?.session, data?.user, isPending, error, refetch]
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
