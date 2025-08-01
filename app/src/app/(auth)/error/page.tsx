'use client';

import { Button } from '@/components/ui/button';
import { getBetterAuthErrorInfo } from '@/lib/errors/better-auth-errors';
import { AlertCircle, ArrowLeft, Mail, RefreshCw, Shield } from 'lucide-react';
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
  const errorMessage = params.get('message');
  const returnUrl = params.get('returnUrl') || '/';

  const getErrorInfo = () => {
    // Handle Better Auth errors first
    if (error && errorMessage) {
      const betterAuthError = {
        code: error,
        message: errorMessage,
      };
      return getBetterAuthErrorInfo(betterAuthError);
    }

    // Legacy error handling for backward compatibility
    switch (error) {
      case 'OAuthSignin':
      case 'OAuthCallback':
      case 'OAUTH_ERROR':
        return {
          title: 'Social Sign-In Failed',
          message: 'There was a problem with social authentication.',
          action: 'Please try again or use email and password.',
        };
      case 'OAuthAccountNotLinked':
      case 'OAUTH_ACCOUNT_NOT_LINKED':
        return {
          title: 'Account Not Linked',
          message: 'This account is not linked to your profile.',
          action:
            'Sign in with your original method first, then link your accounts.',
        };
      case 'EmailSignin':
        return {
          title: 'Email Sign-In Failed',
          message: 'Could not send sign-in email.',
          action: 'Please check your email address and try again.',
        };
      case 'CredentialsSignin':
      case 'INVALID_EMAIL_OR_PASSWORD':
        return {
          title: 'Invalid Credentials',
          message: 'The email or password you entered is incorrect.',
          action: 'Please check your credentials and try again.',
        };
      case 'SessionRequired':
      case 'UNAUTHORIZED':
        return {
          title: 'Authentication Required',
          message: 'You need to be signed in to access this page.',
          action: 'Please sign in to continue.',
        };
      case 'EMAIL_NOT_VERIFIED':
        return {
          title: 'Email Verification Required',
          message: 'Please verify your email address before signing in.',
          action: 'Check your inbox for a verification email.',
        };
      case 'USER_ALREADY_EXISTS':
        return {
          title: 'Account Already Exists',
          message: 'An account with this email address already exists.',
          action: 'Try signing in instead, or use a different email address.',
        };
      default:
        return {
          title: 'Authentication Error',
          message: 'An unexpected error occurred during authentication.',
          action: 'Please try again.',
        };
    }
  };

  const errorInfo = getErrorInfo();

  const getErrorIcon = () => {
    switch (error) {
      case 'EMAIL_NOT_VERIFIED':
        return <Mail className="h-6 w-6 text-blue-500" />;
      case 'SessionRequired':
      case 'UNAUTHORIZED':
        return <Shield className="h-6 w-6 text-yellow-500" />;
      default:
        return <AlertCircle className="h-6 w-6 text-red-500" />;
    }
  };

  const getIconBgColor = () => {
    switch (error) {
      case 'EMAIL_NOT_VERIFIED':
        return 'bg-blue-500/10';
      case 'SessionRequired':
      case 'UNAUTHORIZED':
        return 'bg-yellow-500/10';
      default:
        return 'bg-red-500/10';
    }
  };

  const handleRetry = () => {
    // Handle specific retry logic based on error type
    switch (error) {
      case 'EMAIL_NOT_VERIFIED':
        router.push('/verify-email');
        break;
      case 'USER_ALREADY_EXISTS':
        router.push('/sign-in');
        break;
      default:
        router.push(`/sign-in?callbackUrl=${encodeURIComponent(returnUrl)}`);
    }
  };

  const getRetryButtonText = () => {
    switch (error) {
      case 'EMAIL_NOT_VERIFIED':
        return 'Verify Email';
      case 'USER_ALREADY_EXISTS':
        return 'Sign In Instead';
      default:
        return 'Try Again';
    }
  };

  return (
    <>
      <div className="mb-6 flex flex-col items-center text-center">
        <div
          className={`mb-4 flex h-12 w-12 items-center justify-center rounded-full ${getIconBgColor()}`}
        >
          {getErrorIcon()}
        </div>
        <h5 className="mb-2 font-bold text-2xl text-themeTextWhite">
          {errorInfo.title}
        </h5>
        <p className="max-w-sm text-sm text-themeTextGray leading-tight">
          {errorInfo.message}
        </p>
        {errorInfo.action && (
          <p className="mt-2 max-w-sm text-themeTextGray/80 text-xs leading-tight">
            {errorInfo.action}
          </p>
        )}
      </div>

      <div className="space-y-3">
        <Button onClick={handleRetry} className="w-full">
          <RefreshCw className="mr-2 h-4 w-4" />
          {getRetryButtonText()}
        </Button>

        <Button variant="outline" asChild className="w-full">
          <Link href="/sign-in">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Sign In
          </Link>
        </Button>

        {error === 'EMAIL_NOT_VERIFIED' && (
          <Button variant="ghost" asChild className="w-full">
            <Link href="/sign-up">Don't have an account? Sign up</Link>
          </Button>
        )}
      </div>

      {process.env.NODE_ENV === 'development' && error && (
        <div className="mt-4 rounded-md border border-gray-700/30 bg-gray-900/30 p-3">
          <p className="text-themeTextGray text-xs">
            Error Code: {error}
            {errorMessage && (
              <>
                <br />
                Message: {errorMessage}
              </>
            )}
          </p>
        </div>
      )}
    </>
  );
}
