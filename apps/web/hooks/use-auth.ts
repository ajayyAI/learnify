import { useCallback } from 'react';

import {
  getAuthenticatedSession,
  terminateSession,
} from '@/app/(server)/actions/auth/session';
import { useRouter } from 'next/navigation';

export function useAuth() {
  const router = useRouter();

  const logout = useCallback(async () => {
    try {
      await terminateSession();
      router.push('/signin');
      router.refresh();
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.error('Logout failed:', error);
    }
  }, [router]);

  const checkSession = useCallback(async () => {
    try {
      const session = await getAuthenticatedSession();
      return session;
    } catch (_error) {
      return null;
    }
  }, []);

  return {
    logout,
    checkSession,
  };
}
