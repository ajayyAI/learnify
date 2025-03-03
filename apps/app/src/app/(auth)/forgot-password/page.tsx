'use client';

import ForgotPasswordForm from '@/components/forms/forgot-password';
import { LearnifyLogo } from '@/icons';
import Link from 'next/link';

const ForgotPasswordPage = () => {
  return (
    <>
      <div className="relative flex flex-col items-center justify-center space-y-5">
        <LearnifyLogo className="h-12 w-12 sm:h-14 sm:w-14" />
        <h1 className="text-center font-bold text-2xl text-themeTextWhite">
          Forgot Password
        </h1>
        <p className="max-w-md text-center text-muted-foreground text-sm sm:text-base">
          Enter your email address and we'll send you a link to reset your
          password.
        </p>

        <div className="w-full max-w-md">
          <ForgotPasswordForm />
        </div>

        <p className="mt-4 text-center text-muted-foreground text-sm">
          Remember your password?&nbsp;
          <Link href="/sign-in" className="underline hover:text-brand">
            Sign In
          </Link>
        </p>
      </div>
    </>
  );
};

export default ForgotPasswordPage;
