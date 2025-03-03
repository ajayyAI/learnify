'use client';

import { GradientButton } from '@/components/global/gradient-button';
import { Loader } from '@/components/global/loader';
import { useVerification } from '@/hooks/authentication';
import { LearnifyLogo } from '@/icons';
import { Separator } from '@learnify/design-system/components/ui/separator';
import Link from 'next/link';

const VerifyEmailPage = () => {
  const {
    email,
    isResending,
    getButtonText,
    handleResendEmail,
    isButtonDisabled,
    isHydrated,
  } = useVerification();

  if (!isHydrated || !email) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader loading={true}>Loading...</Loader>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col items-center justify-center space-y-5">
      <LearnifyLogo className="h-12 w-12 sm:h-14 sm:w-14" />
      <h1 className="text-center font-bold text-2xl">Verify Your Email</h1>
      <p className="max-w-md text-center text-muted-foreground text-sm sm:text-base">
        We've sent a verification email to&nbsp;
        <span className="font-semibold text-themeTextWhite">{email}</span>.
        Please click the link in that email to verify your account.
      </p>
      <div className="w-full">
        <Separator orientation="horizontal" className="bg-themeGray" />
      </div>
      <p className="text-center text-muted-foreground text-xs">
        Didn't receive the email? Please check your spam folder or
      </p>
      <GradientButton
        onClick={handleResendEmail}
        disabled={isButtonDisabled}
        className="rounded-2xl px-6 py-3"
      >
        <Loader loading={isResending}>{getButtonText()}</Loader>
      </GradientButton>

      <p className="mt-4 text-center text-muted-foreground text-xs">
        <Link href="/sign-in" className="text-brand hover:underline">
          Return to sign in
        </Link>
        &nbsp;or&nbsp;
        <Link href="/sign-up" className="text-brand hover:underline">
          create a new account
        </Link>
      </p>
    </div>
  );
};

export default VerifyEmailPage;
