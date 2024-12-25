'use client';

import { AuthForm, type FormData } from '@/components/auth/auth-form';
import { GoogleAuthButton } from '@/components/auth/google-auth-button';
import Link from 'next/link';
import { useState } from 'react';

export default function SignUpPage() {
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  async function onSubmit(data: FormData) {
    console.log(data); // Replace with your auth logic
  }

  async function onGoogleSubmit() {
    setIsGoogleLoading(true);
  }

  return (
    <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]">
      <div className="flex flex-col space-y-2 text-center">
        <h1 className="font-semibold text-2xl tracking-tight">
          Create an account
        </h1>
        <p className="text-muted-foreground text-sm">
          Enter your email below to create your account
        </p>
      </div>
      <div className="grid gap-6">
        <AuthForm type="register" onSubmit={onSubmit} />
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">
              Or continue with
            </span>
          </div>
        </div>
        <GoogleAuthButton
          isLoading={isGoogleLoading}
          onSubmit={onGoogleSubmit}
        />
      </div>
      <p className="px-8 text-center text-muted-foreground text-sm">
        By clicking continue, you agree to our{' '}
        <Link
          href="/legal/terms"
          className="underline underline-offset-4 hover:text-brand"
        >
          Terms of Service
        </Link>{' '}
        and{' '}
        <Link
          href="/legal/privacy"
          className="underline underline-offset-4 hover:text-brand"
        >
          Privacy Policy
        </Link>
        .
      </p>
      <p className="px-8 text-center text-muted-foreground text-sm">
        Already have an account?{' '}
        <Link
          href="/login"
          className="underline underline-offset-4 hover:text-brand"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
