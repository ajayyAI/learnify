import SignUpForm from '@/components/forms/sign-up';
import { GoogleAuthButton } from '@/components/global/google-oauth-button';
import { Separator } from '@learnify/design-system/components/ui/separator';
import Link from 'next/link';

const SignUpPage = () => {
  return (
    <>
      <h5 className="pb-2 font-bold text-base text-themeTextWhite">Signup</h5>
      <p className="text-sm text-themeTextGray leading-tight">
        Join our community of learners today! Sign up to unlock premium courses,
        gain new skills, and embark on a personalized educational journey
        tailored to your goals.
      </p>
      <SignUpForm />
      <div className="relative my-10 w-full">
        <div className="-translate-x-1/2 -translate-y-1/2 absolute top-1/2 left-1/2 transform bg-black p-1 text-themeTextGray text-xs sm:p-3">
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
