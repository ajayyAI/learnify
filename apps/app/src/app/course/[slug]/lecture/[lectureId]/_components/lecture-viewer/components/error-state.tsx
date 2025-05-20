'use client';

import { memo } from 'react';

interface ErrorStateProps {
  error?: Error;
  message?: string;
}

/**
 * Error state component for lecture viewer
 * Displays an error message when course data loading fails
 */
export const ErrorState = memo(function ErrorState({
  error,
  message = 'An error occurred while loading the course.',
}: ErrorStateProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center">
      <div className="text-center">
        <h2 className="mb-4 font-bold text-2xl">Failed to load course</h2>
        <p className="text-muted-foreground">{error?.message || message}</p>
      </div>
    </div>
  );
});
