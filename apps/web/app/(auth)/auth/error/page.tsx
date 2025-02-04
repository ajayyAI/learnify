'use client';

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@learnify/design-system/components/ui/alert';
import { Button } from '@learnify/design-system/components/ui/button';
import { AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

const errorMessages = {
  authentication_failed: 'Authentication failed. Please try again.',
  missing_tokens:
    'Authentication tokens are missing. Please try logging in again.',
  session_creation_failed: 'Failed to create session. Please try again.',
  default: 'An error occurred during authentication.',
};

function AuthErrorContent() {
  const searchParams = useSearchParams();
  const errorKey = searchParams.get('error');
  const errorMessage =
    errorMessages[errorKey as keyof typeof errorMessages] ||
    errorMessages.default;

  return (
    <div className="container flex min-h-screen flex-col items-center justify-center py-12">
      <Alert variant="destructive" className="mb-6 max-w-md">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Authentication Error</AlertTitle>
        <AlertDescription>{errorMessage}</AlertDescription>
      </Alert>

      <div className="flex gap-4">
        <Button asChild>
          <Link href="/signin">Try Again</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/">Go Home</Link>
        </Button>
      </div>
    </div>
  );
}

export default function AuthErrorPage() {
  return (
    <Suspense>
      <AuthErrorContent />
    </Suspense>
  );
}
