"use client";

import type { ClientSession } from '@learnify/types/src/auth/types';
import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import useSWR from 'swr';
import {
  deleteClientSession,
  getClientSession,
} from '@/app/actions/auth/session-client';

interface SessionContextType {
  session: ClientSession | null;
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
  } = useSWR<ClientSession | null>('session', async () => getClientSession(), {
    revalidateOnFocus: true,
    revalidateOnReconnect: true,
    refreshInterval: 5 * 60 * 1000, // Refresh every 5 minutes
    shouldRetryOnError: false,
    suspense: false,
    revalidateOnMount: true,
    dedupingInterval: 1000, // Dedupe requests within 1 second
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

  const value: SessionContextType = useMemo(
    () => ({
      session: sessionData ?? null,
      isLoading,
      error: error as Error | null,
      mutate: async () => {
        await mutate();
      },
      signOut,
    }),
    [sessionData, isLoading, error, mutate, signOut]
  );

  return (
    <SessionContext.Provider value={value}>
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