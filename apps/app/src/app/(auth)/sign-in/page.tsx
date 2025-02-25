import SignInForm from '@/components/forms/sign-in';
import { GoogleAuthButton } from '@/components/global/google-oauth-button';
import { Separator } from '@learnify/design-system/components/ui/separator';
import Link from 'next/link';

const SignInPage = () => {
  return (
    <>
      <h5 className="pb-2 font-bold text-base text-themeTextWhite">Login</h5>
      <p className="text-sm text-themeTextGray leading-tight">
        Welcome back! Access our top-tier courses to advance your skills,
        explore new subjects, and enjoy the flexibility of learning at your own
        pace.
      </p>
      <SignInForm />
      <div className="relative my-10 w-full">
        <div className="-translate-x-1/2 -translate-y-1/2 absolute top-1/2 left-1/2 transform bg-black p-1 text-themeTextGray text-xs sm:p-3">
          OR CONTINUE WITH
        </div>
        <Separator orientation="horizontal" className="bg-themeGray" />
      </div>
      <GoogleAuthButton />
      <p className="mt-4 text-center text-muted-foreground text-sm">
        New to Learnify?&nbsp;
        <Link href="/sign-up" className="underline hover:text-brand">
          Sign Up
        </Link>
      </p>
    </>
  );
};

export default SignInPage;
