'use client';

import { refreshSession } from '@/lib/auth/refresh-session';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

/**
 * Universal auth callback handler for better-auth 1.3.4
 *
 * Handles callbacks from all auth methods:
 * - Social providers (Google, GitHub, etc.)
 * - Magic link authentication
 * - Email verification
 */
export default function AuthCallback() {
  const router = useRouter();
  const params = useSearchParams();
  const returnUrl = params.get('returnUrl') || '/';

  useEffect(() => {
    const handleCallback = async () => {
      try {
        // Refresh session to sync client state with server cookies
        await refreshSession();

        // Use replace for smooth navigation without page reload
        router.replace(returnUrl);
      } catch (error) {
        // biome-ignore lint/suspicious/noConsole:no
        console.error('Auth callback error:', error);
        router.replace(`/error?returnUrl=${encodeURIComponent(returnUrl)}`);
      }
    };

    handleCallback();
  }, [returnUrl, router]);

  return (
    <div className="flex items-center justify-center">
      <div className="text-center">
        <div className="mx-auto mb-3 h-6 w-6 animate-spin rounded-full border-themeTextWhite border-b-2" />
        <p className="text-sm text-themeTextGray">
          Completing authentication...
        </p>
      </div>
    </div>
  );
}
