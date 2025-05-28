'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { AlertCircle } from 'lucide-react';
import { useEffect } from 'react';

// biome-ignore lint/suspicious/noShadowRestrictedNames: <explanation>
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // biome-ignore lint/suspicious/noConsole: <explanation>
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <div className="mx-auto w-full max-w-[1920px]">
        {/* Mobile Header */}
        <div className="sticky top-0 z-50 flex h-14 items-center justify-between border-white/10 border-b bg-background px-4 lg:hidden">
          <div className="h-9 w-9" />
          <div className="h-5 w-40" />
          <div className="w-9" />
        </div>

        {/* Error Content */}
        <div className="flex flex-1 flex-col items-center justify-center p-4">
          <div className="flex w-full max-w-2xl flex-col items-center rounded-xl bg-black/80 p-8 text-center">
            <AlertCircle className="mb-4 h-12 w-12 text-red-500" />
            <h2 className="mb-2 font-bold text-2xl text-white">
              Something went wrong!
            </h2>
            <p className="mb-6 text-muted-foreground">
              {error.message || 'An unexpected error occurred'}
            </p>
            <Button
              onClick={reset}
              className="bg-purple-600 text-white hover:bg-purple-700"
            >
              Try again
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
