'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { Card } from '@learnify/design-system/components/ui/card';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { memo } from 'react';

interface ErrorStateProps {
  message?: string;
  onRetry: () => void;
}

/**
 * Error state component for course description
 * Memoized to prevent unnecessary re-renders
 */
export const ErrorState = memo(function ErrorState({
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <Card className="p-8 text-center">
      <AlertCircle className="mx-auto h-12 w-12 text-red-500" />
      <h3 className="mt-4 font-semibold text-xl">
        Failed to load course details
      </h3>
      <p className="mt-2 text-muted-foreground">
        {message || 'An error occurred while loading the course information.'}
      </p>
      <Button variant="outline" size="sm" onClick={onRetry} className="mt-4">
        <RefreshCw className="mr-2 h-4 w-4" /> Retry
      </Button>
    </Card>
  );
});
