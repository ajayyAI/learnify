'use client';

import { useSessionContext } from '@/providers/session-provider';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect } from 'react';

interface UseSessionGuardOptions {
  /**
   * Required role for access
   */
  requiredRole?: string;

  /**
   * Redirect path when not authenticated
   */
  redirectTo?: string;

  /**
   * Whether to redirect immediately or just return status
   */
  autoRedirect?: boolean;
}

/**
 * Helper function to build redirect URL with callback
 */
function buildRedirectUrl(redirectTo: string): string {
  if (redirectTo !== '/sign-in') {
    return redirectTo;
  }

  const currentPath = window.location.pathname;
  return `/sign-in?callbackUrl=${encodeURIComponent(currentPath)}`;
}

/**
 * Hook to guard components/pages that require authentication
 * Handles session expiration and role-based access control
 */
export function useSessionGuard(options: UseSessionGuardOptions = {}) {
  const {
    requiredRole,
    redirectTo = '/sign-in',
    autoRedirect = true,
  } = options;

  const { user, isPending, isAuthenticated, error, refetch } =
    useSessionContext();
  const router = useRouter();

  const handleRedirect = useCallback(
    (path: string) => {
      if (autoRedirect) {
        router.replace(path);
      }
    },
    [autoRedirect, router]
  );

  const handleAuthError = useCallback(() => {
    const redirectUrl = buildRedirectUrl(redirectTo);
    handleRedirect(redirectUrl);
  }, [redirectTo, handleRedirect]);

  const handleUnauthenticated = useCallback(() => {
    const redirectUrl = buildRedirectUrl(redirectTo);
    handleRedirect(redirectUrl);
  }, [redirectTo, handleRedirect]);

  const handleRoleViolation = useCallback(() => {
    handleRedirect('/');
  }, [handleRedirect]);

  useEffect(() => {
    if (isPending) return;

    if (error) {
      handleAuthError();
      return;
    }

    if (!isAuthenticated) {
      handleUnauthenticated();
      return;
    }

    if (requiredRole && user?.role !== requiredRole) {
      handleRoleViolation();
      return;
    }
  }, [
    user,
    isPending,
    isAuthenticated,
    error,
    requiredRole,
    handleAuthError,
    handleUnauthenticated,
    handleRoleViolation,
  ]);

  const hasRequiredRole = requiredRole ? user?.role === requiredRole : true;
  const canAccess = isAuthenticated && hasRequiredRole;

  return {
    user,
    isPending,
    isAuthenticated,
    error,
    refetch,
    hasRequiredRole,
    canAccess,
  };
}
