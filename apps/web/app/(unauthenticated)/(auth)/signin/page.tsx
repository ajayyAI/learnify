'use client';

import { AuthForm } from '@/components/auth/auth-form';
import { GoogleAuthButton } from '@/components/auth/google-auth-button';
import type { AuthFormData } from '@/lib/validations/auth';
import Link from 'next/link';
import { useState } from 'react';

export default function SignInPage() {
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  async function onSubmit(data: AuthFormData['login']) {
    console.log(data); // Replace with your auth logic
  }

  async function onGoogleSubmit() {
    setIsGoogleLoading(true);
  }

  return (
    <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]">
      <div className="flex flex-col space-y-2 text-center">
        <h1 className="font-semibold text-2xl tracking-tight">Welcome back</h1>
        <p className="text-muted-foreground text-sm">
          Enter your email to sign in to your account
        </p>
      </div>
      <div className="grid gap-6">
        <AuthForm<'login'> type="login" onSubmit={onSubmit} />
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
        <Link
          href="/reset-password"
          className="underline underline-offset-4 hover:text-brand"
        >
          Forgot your password?
        </Link>
      </p>
      <p className="px-8 text-center text-muted-foreground text-sm">
        Don&apos;t have an account?{' '}
        <Link
          href="/signup"
          className="underline underline-offset-4 hover:text-brand"
        >
          Sign up
        </Link>
      </p>
    </div>
  );
}
