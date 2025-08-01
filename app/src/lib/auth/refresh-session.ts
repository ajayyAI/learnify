import { authClient } from '@/lib/auth/auth-client';

/**
 * Force refresh session by bypassing cookie cache
 * This ensures we get the latest session state from the database
 */
export const refreshSession = async () => {
  try {
    // Force database lookup by disabling cookie cache
    const session = await authClient.getSession({
      query: { disableCookieCache: true },
    });

    // If no session found, ensure client state is cleared
    if (!session?.data?.user && typeof window !== 'undefined') {
      localStorage.removeItem('auth-session');
      sessionStorage.removeItem('auth-session');
    }

    return session;
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole:no
    console.error('Failed to refresh session:', error);
    // Clear client-side cache on error
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth-session');
      sessionStorage.removeItem('auth-session');
    }
    return null;
  }
};
