'use client';

import MagicLinkForm from '@/components/forms/magic-link/page';
import SignInForm from '@/components/forms/sign-in';
import { GoogleAuthButton } from '@/components/global/google-oauth-button';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

const SignInPage = () => {
  const [activeTab, setActiveTab] = useState<string>('email');
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl');

  return (
    <>
      <h5 className="pb-2 font-bold text-3xl text-themeTextWhite">Login</h5>
      <p className="text-sm text-themeTextGray leading-tight">
        Welcome back to the journey of learning!
      </p>

      <Tabs
        defaultValue="email"
        value={activeTab}
        onValueChange={setActiveTab}
        className="mt-6 w-full"
      >
        <TabsList className="grid w-full grid-cols-2 rounded-xl border border-gray-700/30 bg-gray-900/30 backdrop-blur-sm">
          <TabsTrigger value="email">Email Login</TabsTrigger>
          <TabsTrigger value="magic">Magic Link</TabsTrigger>
        </TabsList>

        <TabsContent value="email" className="mt-4">
          <SignInForm
            callbackURL={callbackUrl || undefined}
            shouldRedirect={true}
          />
          <div className="mt-2 text-center">
            <Link
              href="/forgot-password"
              className="text-themeTextGray text-xs hover:text-themeTextWhite"
            >
              Forgot password?
            </Link>
          </div>
        </TabsContent>

        <TabsContent value="magic" className="mt-4">
          <MagicLinkForm callbackURL={callbackUrl || undefined} />
        </TabsContent>
      </Tabs>

      <div className="relative my-7 flex w-full items-center sm:my-10">
        <Separator className="flex-1 bg-themeGray" />
        <span className="px-2 text-[10px] text-themeTextGray sm:px-3 sm:text-xs">
          OR CONTINUE WITH
        </span>
        <Separator className="flex-1 bg-themeGray" />
      </div>

      <GoogleAuthButton callbackURL={callbackUrl || undefined} />

      <p className="mt-4 text-center text-muted-foreground text-sm">
        Don't have an account?&nbsp;
        <Link href="/sign-up" className="underline hover:text-brand">
          Sign Up
        </Link>
      </p>
    </>
  );
};

export default SignInPage;
