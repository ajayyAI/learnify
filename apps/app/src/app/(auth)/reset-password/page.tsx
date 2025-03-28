'use client';

import ResetPasswordForm from '@/components/forms/reset-password';
import { GradientButton } from '@/components/global/gradient-button';
import { LearnifyLogo } from '@/icons';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

const ResetPasswordContent = () => {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const error = searchParams.get('error');

  if (error) {
    return (
      <div className="relative flex flex-col items-center justify-center space-y-5">
        <LearnifyLogo className="h-12 w-12 sm:h-14 sm:w-14" />
        <h1 className="text-center font-bold text-2xl text-themeTextWhite">
          Reset Link Error
        </h1>
        <p className="max-w-md text-center text-muted-foreground text-sm sm:text-base">
          {error === 'INVALID_TOKEN'
            ? 'This reset link is invalid or has expired.'
            : 'An error occurred with your reset request.'}
          &nbsp;Please request a new password reset link.
        </p>
        <div className="mt-4 flex flex-col items-center space-y-3">
          <Link href="/forgot-password">
            <GradientButton className="mt-2 rounded-2xl">
              Request New Reset Link
            </GradientButton>
          </Link>
          <Link
            href="/sign-in"
            className="text-muted-foreground text-xs hover:text-brand"
          >
            Return to Sign In
          </Link>
        </div>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="relative flex flex-col items-center justify-center space-y-5">
        <LearnifyLogo className="h-12 w-12 sm:h-14 sm:w-14" />
        <h1 className="text-center font-bold text-2xl text-themeTextWhite">
          Invalid Reset Request
        </h1>
        <p className="max-w-md text-center text-muted-foreground text-sm sm:text-base">
          No password reset token was provided. Please request a new password
          reset link.
        </p>
        <div className="mt-4 flex flex-col items-center space-y-3">
          <Link href="/forgot-password">
            <GradientButton className="mt-2 rounded-2xl">
              Request New Reset Link
            </GradientButton>
          </Link>
          <Link
            href="/sign-in"
            className="text-muted-foreground text-xs hover:text-brand"
          >
            Return to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col items-center justify-center space-y-5">
      <LearnifyLogo className="h-12 w-12 sm:h-14 sm:w-14" />
      <div>
        <h1 className="mb-2 text-center font-bold text-2xl text-themeTextWhite">
          Reset Password
        </h1>
        <p className="max-w-md text-center text-muted-foreground text-sm sm:text-base">
          Enter your new password below.
        </p>
      </div>
      <div className="w-full max-w-md">
        <ResetPasswordForm token={token} />
      </div>

      <p className="mt-4 text-center text-muted-foreground text-sm">
        Remember your password?&nbsp;
        <Link href="/sign-in" className="underline hover:text-brand">
          Sign In
        </Link>
      </p>
    </div>
  );
};

const ResetPasswordRedirect = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ResetPasswordContent />
    </Suspense>
  );
};

export default ResetPasswordRedirect;
