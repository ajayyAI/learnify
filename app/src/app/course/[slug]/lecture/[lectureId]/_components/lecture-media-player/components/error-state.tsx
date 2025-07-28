'use client';

import { Button } from '@/components/ui/button';
import { getUserFriendlyErrorMessage } from '@/utils/error-handling';
import { AlertCircle } from 'lucide-react';
import { memo } from 'react';

export interface ErrorStateProps {
  error: unknown;
  onRetry?: () => void;
}

/**
 * Error state component for the media player
 */
export const ErrorState = memo(function ErrorState({
  error,
  onRetry = () => window.location.reload(),
}: ErrorStateProps) {
  // Use our unified error handling to get a user-friendly message
  const errorMessage = error
    ? getUserFriendlyErrorMessage(error)
    : 'Failed to load content';

  return (
    <div className="flex h-full w-full items-center justify-center bg-background p-4">
      <div className="flex aspect-video w-full max-w-6xl flex-col items-center justify-center rounded-xl border border-white/20 bg-black/80">
        <div className="flex flex-col items-center gap-2 text-center">
          <AlertCircle aria-hidden="true" className="h-10 w-10 text-red-500" />
          <p className="text-lg text-white">{errorMessage}</p>
          <Button
            className="mt-2 cursor-pointer rounded-lg bg-purple-600 px-4 py-2 text-white hover:bg-purple-700"
            onClick={onRetry}
            size="sm"
            variant="outline"
          >
            Retry
          </Button>
        </div>
      </div>
    </div>
  );
});
