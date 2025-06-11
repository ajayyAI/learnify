'use client';

import { Button } from '@/components/ui/button';
import { AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

const errorMessages: Record<string, { title: string; message: string }> = {
  'failed-to-load-lectures': {
    title: 'Failed to load course content',
    message:
      'We encountered an issue loading the course content. Please try again later.',
  },
  'no-valid-lesson-found': {
    title: 'No lessons available',
    message: 'This course does not have any lessons available yet.',
  },
};

export default function LectureError({
  error,
}: {
  error: Error & { digest?: string };
}) {
  const searchParams = useSearchParams();
  const errorParam = searchParams.get('error');
  const params = useParams();

  const handleTryAgain = () => {
    // Force a full page reload to clear any error state
    window.location.href = `/course/${params.slug}/lecture`;
  };

  useEffect(() => {
    // biome-ignore lint/suspicious/noConsole: Error logging
    console.error('Error in lecture page:', error);
  }, [error]);

  // Get the error message based on the error parameter or the error object
  const getErrorMessage = () => {
    if (errorParam && errorParam in errorMessages) {
      return errorMessages[errorParam as keyof typeof errorMessages];
    }

    if (error.message in errorMessages) {
      return errorMessages[error.message as keyof typeof errorMessages];
    }

    return {
      title: 'Something went wrong',
      message:
        error.message || 'An unexpected error occurred. Please try again.',
    };
  };

  const { title, message } = getErrorMessage();

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <div className="mx-auto w-full max-w-[1920px]">
        {/* Error Content */}
        <div className="flex min-h-[calc(100vh-4rem)] flex-1 flex-col items-center justify-center p-4">
          <div className="flex w-full max-w-2xl flex-col items-center rounded-xl border bg-card p-8 text-center shadow-lg">
            <AlertCircle className="mb-4 h-12 w-12 text-red-500" />
            <h2 className="mb-2 font-bold text-2xl">{title}</h2>
            <p className="mb-6 text-muted-foreground">{message}</p>
            <div className="flex gap-4">
              <Button asChild variant="outline">
                <Link href={'/courses'}>Back to Courses</Link>
              </Button>
              <Button
                onClick={handleTryAgain}
                className="bg-purple-600 text-white hover:bg-purple-700"
              >
                Try Again
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
