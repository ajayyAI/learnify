'use client';

import { useCallback, useEffect, useState } from 'react';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  image: string;
}

interface Session {
  id: string;
  userId: string;
  expiresAt: string;
  ipAddress: string;
  userAgent: string;
}

interface SessionState {
  user: User;
  session: Session;
}

interface UseSessionResult {
  user?: User;
  role?: string;
  session?: Session;
  isPending: boolean;
  error: Error | null;
  refetch: () => void;
}

export const useSession = (): UseSessionResult => {
  const [sessionState, setSessionState] = useState<SessionState | null>(null);
  const [isPending, setIsPending] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchSession = useCallback(() => {
    setIsPending(true);
    setError(null);

    const timer = setTimeout(() => {
      try {
        setSessionState({
          user: {
            id: 'user_123456789',
            email: 'student@example.com',
            name: 'John Doe',
            role: 'ADMIN',
            image:
              'https://lh3.googleusercontent.com/-HTSXiWMnGvk/AAAAAAAAAAI/AAAAAAAAAAA/ALKGfkn8OzhkxIRkGVE7wrFMeAVX72rvAw/s128-c/photo.jpg',
          },
          session: {
            id: 'sess_abcdef123456',
            userId: 'user_123456789',
            expiresAt: new Date(
              Date.now() + 7 * 24 * 60 * 60 * 1000
            ).toISOString(),
            ipAddress: '203.0.113.42',
            userAgent:
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ...',
          },
        });
        setIsPending(false);
      } catch (err) {
        setError(err as Error);
        setIsPending(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const cleanup = fetchSession();
    return cleanup;
  }, [fetchSession]);

  return {
    user: sessionState?.user,
    role: sessionState?.user?.role,
    session: sessionState?.session,
    isPending,
    error,
    refetch: fetchSession,
  };
};
