'use client';

import { useSessionGuard } from '@/hooks/use-session-guard';

export default function AdminCheck() {
  const { isPending, canAccess } = useSessionGuard({
    requiredRole: 'ADMIN',
    redirectTo: '/sign-in',
    autoRedirect: true,
  });

  // Show loading state while checking
  if (isPending) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
        <div className="text-center">
          <div className="mx-auto mb-3 h-6 w-6 animate-spin rounded-full border-2 border-primary border-b-transparent" />
          <p className="text-muted-foreground text-sm">Verifying access...</p>
        </div>
      </div>
    );
  }

  // If access is not granted, don't render anything (redirect will happen)
  if (!canAccess) {
    return null;
  }

  return null;
}
