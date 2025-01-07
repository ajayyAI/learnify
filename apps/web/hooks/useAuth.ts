import { useCallback } from 'react';
import { deleteSession, getClientSession } from '@/app/actions/auth/session';
import { useRouter } from 'next/navigation';

export function useAuth() {
  const router = useRouter();

  const logout = useCallback(async () => {
    try {
      await deleteSession();
      router.push('/login'); // or your login route
      router.refresh();
    } catch (error) {
      console.error('Logout failed:', error);
    }
  }, [router]);

  const checkSession = useCallback(async () => {
    try {
      const session = await getClientSession();
      return session;
    } catch (error) {
      console.error('Session check failed:', error);
      return null;
    }
  }, []);

  return {
    logout,
    checkSession,
  };
}
