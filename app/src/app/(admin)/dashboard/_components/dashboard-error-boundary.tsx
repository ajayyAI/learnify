'use client';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useEffect } from 'react';

interface DashboardErrorBoundaryProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export function DashboardErrorBoundary({
  error,
  reset,
}: DashboardErrorBoundaryProps) {
  useEffect(() => {
    // Log the error to an error reporting service
    // biome-ignore  lint/suspicious/noConsole:no
    console.error('Dashboard error:', error);
  }, [error]);

  return (
    <div className="flex flex-1 items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
            <AlertTriangle className="h-6 w-6 text-destructive" />
          </div>
          <CardTitle>Something went wrong</CardTitle>
          <CardDescription>
            We encountered an error while loading the dashboard. Please try
            again.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg bg-muted p-3">
            <p className="text-muted-foreground text-sm">
              Error: {error.message}
            </p>
            {error.digest && (
              <p className="mt-1 text-muted-foreground text-xs">
                ID: {error.digest}
              </p>
            )}
          </div>
          <Button onClick={reset} className="w-full">
            <RefreshCw className="mr-2 h-4 w-4" />
            Try again
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
