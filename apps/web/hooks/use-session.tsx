'use client';

import { terminateSession } from '@/app/(server)/actions/auth/session';
import type { ClientSession } from '@learnify/types/src/auth/types';
import { useRouter } from 'next/navigation';
import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import useSWR from 'swr';
import { useAuth } from './use-auth';

interface SessionContextType {
  session: ClientSession | null;
  isLoading: boolean;
  error: Error | null;
  mutate: () => Promise<void>;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionContextType | undefined>(undefined);

// Constants for session management
const SESSION_REFRESH_INTERVAL = 5 * 60 * 1000; // 5 minutes
const SESSION_DEDUPING_INTERVAL = 1000; // 1 second
const SESSION_KEY = 'session';
const SESSION_RETRY_COUNT = 3;
const SESSION_RETRY_INTERVAL = 2000; // 2 seconds

export function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const initialLoadRef = useRef(true);
  const retryCountRef = useRef(0);
  const [isInitialized, setIsInitialized] = useState(false);
  const { checkSession } = useAuth();

  // Memoize the fetch function to avoid infinite loops
  const fetchSession = useCallback(async () => {
    try {
      const session = await checkSession();
      retryCountRef.current = 0; // Reset retry count on success
      return session;
    } catch (error) {
      if (retryCountRef.current < SESSION_RETRY_COUNT) {
        retryCountRef.current++;
        // Exponential backoff
        const delay = SESSION_RETRY_INTERVAL * 2 ** (retryCountRef.current - 1);
        await new Promise((resolve) => setTimeout(resolve, delay));
        return fetchSession(); // Retry
      }
      throw error;
    }
  }, [checkSession]);

  const {
    data: sessionData,
    error,
    isLoading,
    mutate,
  } = useSWR<ClientSession | null>(
    SESSION_KEY, // Prevent initial fetch until initialized
    fetchSession,
    {
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      refreshInterval: SESSION_REFRESH_INTERVAL,
      shouldRetryOnError: (err) => {
        // Only retry on network errors, not auth errors
        return (
          err instanceof Error &&
          (err.name === 'NetworkError' || err.name === 'TimeoutError')
        );
      },
      suspense: false,
      revalidateOnMount: true,
      dedupingInterval: SESSION_DEDUPING_INTERVAL,
      onError: (err) => {
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.error('Session error:', err);
        // Reset retry count on permanent error
        retryCountRef.current = 0;
      },
      revalidateIfStale: true,
      keepPreviousData: true, // Keep previous session data while revalidating
    }
  );

  // Initialize session state
  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    if (!isInitialized) {
      setIsInitialized(true);
    }
  }, []);

  // Preload session data on mount
  useEffect(() => {
    if (initialLoadRef.current && isInitialized) {
      // biome-ignore lint/complexity/noVoid: <explanation>
      void mutate();
      initialLoadRef.current = false;
    }
  }, [mutate, isInitialized]);

  const signOut = useCallback(async () => {
    try {
      await terminateSession();
      // Clear session immediately
      await mutate(null, {
        revalidate: false,
        optimisticData: null,
      });
      router.push('/');
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.error('Failed to sign out:', error);
      throw error;
    }
  }, [mutate, router]);

  const value = useMemo<SessionContextType>(
    () => ({
      session: sessionData ?? null,
      isLoading: isLoading || !isInitialized,
      error: error as Error | null,
      mutate: async () => {
        try {
          await mutate(undefined, {
            revalidate: true,
            populateCache: true,
            rollbackOnError: true,
          });
        } catch (err) {
          // biome-ignore lint/suspicious/noConsole: <explanation>
          console.error('Failed to refresh session:', err);
          throw err;
        }
      },
      signOut,
    }),
    [sessionData, isLoading, error, mutate, signOut, isInitialized]
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

// Custom hook with type safety
export function useSession(): SessionContextType {
  const context = useContext(SessionContext);
  if (context === undefined) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return context;
}
