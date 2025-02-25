import SignUpForm from '@/components/forms/sign-up';
import { GoogleAuthButton } from '@/components/global/google-oauth-button';
import { Separator } from '@learnify/design-system/components/ui/separator';
import Link from 'next/link';

const SignUpPage = () => {
  return (
    <>
      <h5 className="pb-2 font-bold text-3xl text-themeTextWhite">Sign up</h5>
      <p className="text-sm text-themeTextGray leading-tight">
        Join our community of learners today!
      </p>
      <SignUpForm />
      <div className="relative my-10 w-full">
        <div className="-translate-x-1/2 -translate-y-1/2 absolute top-1/2 left-1/2 transform bg-black p-1 text-[10px] text-themeTextGray sm:p-3 sm:text-xs">
          OR CONTINUE WITH
        </div>
        <Separator orientation="horizontal" className="bg-themeGray" />
      </div>
      <GoogleAuthButton />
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
