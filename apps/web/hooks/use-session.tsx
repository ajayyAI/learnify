"use client";

import type { Session } from '@learnify/types/src/auth/types';
import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, type ReactNode } from 'react';
import useSWR from 'swr';
import {
  deleteClientSession,
  getClientSession,
} from '@/app/actions/auth/session-client';

interface SessionContextType {
  session: Session | null;
  isLoading: boolean;
  error: Error | null;
  mutate: () => Promise<void>;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionContextType | undefined>(undefined);

export function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const {
    data: sessionData,
    error,
    isLoading,
    mutate,
  } = useSWR<Session | null>('session', async () => getClientSession(), {
    revalidateOnFocus: true,
    revalidateOnReconnect: true,
    refreshInterval: 5 * 60 * 1000, // Refresh every 5 minutes
    shouldRetryOnError: false,
  });

  const signOut = useCallback(async () => {
    try {
      await deleteClientSession();
      await mutate(null, false);
      router.push('/signin');
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.error('Failed to sign out:', error);
    }
  }, [mutate, router]);

  // Handle all possible states of sessionData
  const session: Session | null =
    sessionData === undefined ? null : sessionData;

  return (
    <SessionContext.Provider
      value={{
        session,
        isLoading,
        error: error as Error | null,
        mutate: async () => {
          await mutate();
        },
        signOut,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);
  if (context === undefined) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return context;
}