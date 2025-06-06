'use client';

import { Button } from '@/components/ui/button';
import { fonts } from '@/lib/fonts';
import { captureException } from '@sentry/nextjs';
import { useEffect } from 'react';

type GlobalErrorProperties = {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
};

const GlobalError = ({ error, reset }: GlobalErrorProperties) => {
  useEffect(() => {
    captureException(error);
  }, [error]);

  return (
    <html lang="en" className={fonts}>
      <body className="flex h-screen items-center justify-center bg-background">
        <div className="text-center">
          <h2 className="mb-4 font-bold text-3xl text-foreground">
            Something went wrong!
          </h2>
          <p className="mb-8 text-lg text-muted-foreground">{error.message}</p>
          <Button
            onClick={() => reset()}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            Try again
          </Button>
        </div>
      </body>
    </html>
  );
};

export default GlobalError;
