import { useEffect, useState } from 'react';
import type { ErrorFallbackProps, FormStepWrapperProps } from './types';

export function ErrorFallback({ onRetry }: ErrorFallbackProps) {
  return (
    <div className="flex min-h-[400px] items-center justify-center">
      <div className="text-center">
        <div className="mb-4 text-destructive">
          <svg
            className="mx-auto h-12 w-12"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z"
            />
          </svg>
        </div>
        <h3 className="mb-2 font-medium text-lg">Something went wrong</h3>
        <p className="text-muted-foreground text-sm">
          There was an error loading this step. Please try refreshing the page.
        </p>
        <button
          onClick={onRetry}
          className="mt-4 rounded-md bg-primary px-4 py-2 text-primary-foreground text-sm hover:bg-primary/90"
        >
          Try Again
        </button>
      </div>
    </div>
  );
}

export function FormStepWrapper({ children, onError }: FormStepWrapperProps) {
  const [hasError, setHasError] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (error) {
      onError(error);
    }
  }, [error, onError]);

  if (hasError && error) {
    return (
      <ErrorFallback
        error={error}
        onRetry={() => {
          setHasError(false);
          setError(null);
        }}
      />
    );
  }

  return (
    <div
      onError={(e: any) => {
        console.error('Form step error:', e);
        setError(e.error || new Error('Unknown error'));
        setHasError(true);
      }}
    >
      {children}
    </div>
  );
}
