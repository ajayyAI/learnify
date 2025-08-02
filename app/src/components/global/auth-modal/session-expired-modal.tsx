'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useState } from 'react';

interface SessionExpiredModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function buildSignInUrl(options: {
  callbackUrl?: string;
  reason?: 'session-expired' | 'unauthorized' | 'signed-out';
  baseUrl?: string;
}): string {
  const { callbackUrl, reason, baseUrl = '/sign-in' } = options;
  const url = new URL(baseUrl, window.location.origin);

  if (callbackUrl) {
    url.searchParams.set('callbackUrl', callbackUrl);
  }

  if (reason) {
    url.searchParams.set('reason', reason);
  }

  return url.toString();
}

export function SessionExpiredModal({
  open,
  onOpenChange,
}: SessionExpiredModalProps) {
  const [isRedirecting, setIsRedirecting] = useState(false);
  const handleSignIn = () => {
    setIsRedirecting(true);
    const currentPath = window.location.pathname;
    const redirectUrl = buildSignInUrl({
      callbackUrl: currentPath,
      reason: 'session-expired',
    });

    // Use window.location for full page reload to clear any cached state
    window.location.href = redirectUrl;
  };

  const handleRefresh = () => {
    window.location.reload();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/20">
            <AlertTriangle className="h-6 w-6 text-amber-600 dark:text-amber-400" />
          </div>
          <DialogTitle className="font-semibold text-xl">
            Session Expired
          </DialogTitle>
          <DialogDescription className="text-center">
            Your session has expired for security reasons. Please sign in again
            to continue using the application.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button
            variant="outline"
            onClick={handleRefresh}
            className="w-full sm:w-auto"
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh Page
          </Button>
          <Button
            onClick={handleSignIn}
            disabled={isRedirecting}
            className="w-full sm:w-auto"
          >
            {isRedirecting ? (
              <>
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                Redirecting...
              </>
            ) : (
              'Sign In Again'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
