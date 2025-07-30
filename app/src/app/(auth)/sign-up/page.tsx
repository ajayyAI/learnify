'use client';

import SignUpForm from '@/components/forms/sign-up';
import { GoogleAuthButton } from '@/components/global/google-oauth-button';
import { Separator } from '@/components/ui/separator';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

const SignUpPage = () => {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl');
  return (
    <>
      <h5 className="pb-2 font-bold text-3xl text-themeTextWhite">Sign up</h5>
      <p className="text-sm text-themeTextGray leading-tight">
        Join our community of learners today!
      </p>
      <SignUpForm
        callbackURL={callbackUrl || undefined}
        shouldRedirect={true}
      />

      <div className="relative my-7 flex w-full items-center sm:my-10">
        <Separator className="flex-1 bg-themeGray" />
        <span className="px-2 text-[10px] text-themeTextGray sm:px-3 sm:text-xs">
          OR CONTINUE WITH
        </span>
        <Separator className="flex-1 bg-themeGray" />
      </div>

      <GoogleAuthButton callbackURL={callbackUrl || undefined} />

      <p className="mt-4 text-center text-muted-foreground text-sm">
        Already have an account?&nbsp;
        <Link href="/sign-in" className="underline hover:text-brand">
          Login
        </Link>
      </p>
    </>
  );
};

export default SignUpPage;
