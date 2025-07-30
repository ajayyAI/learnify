'use client';

import { Button } from '@/components/ui/button';
import { AlertCircle, ArrowLeft, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

/**
 * Authentication error page
 * Handles various auth errors with clean UI matching the design system
 */
export default function AuthError() {
  const router = useRouter();
  const params = useSearchParams();

  const error = params.get('error');
  const returnUrl = params.get('returnUrl') || '/';

  const getErrorMessage = () => {
    switch (error) {
      case 'OAuthSignin':
      case 'OAuthCallback':
        return 'There was a problem with social authentication. Please try again.';
      case 'OAuthAccountNotLinked':
        return 'This account is not linked. Sign in with your original method first.';
      case 'EmailSignin':
        return 'Could not send sign-in email. Please check your email address.';
      case 'CredentialsSignin':
        return 'Invalid email or password. Please check your credentials.';
      case 'SessionRequired':
        return 'You need to be signed in to access this page.';
      default:
        return 'An unexpected error occurred during authentication.';
    }
  };

  const handleRetry = () => {
    router.push(`/sign-in?callbackUrl=${encodeURIComponent(returnUrl)}`);
  };

  return (
    <>
      <div className="mb-6 flex flex-col items-center text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10">
          <AlertCircle className="h-6 w-6 text-red-500" />
        </div>
        <h5 className="mb-2 font-bold text-2xl text-themeTextWhite">
          Authentication Error
        </h5>
        <p className="max-w-sm text-sm text-themeTextGray leading-tight">
          {getErrorMessage()}
        </p>
      </div>

      <div className="space-y-3">
        <Button onClick={handleRetry} className="w-full">
          <RefreshCw className="mr-2 h-4 w-4" />
          Try Again
        </Button>

        <Button variant="outline" asChild className="w-full">
          <Link href="/sign-in">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Sign In
          </Link>
        </Button>
      </div>

      {error && (
        <div className="mt-4 rounded-md border border-gray-700/30 bg-gray-900/30 p-3">
          <p className="text-themeTextGray text-xs">Error: {error}</p>
        </div>
      )}
    </>
  );
}
