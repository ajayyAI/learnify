'use client';

import { AuthForm } from '@/components/auth/auth-form';
import type { AuthFormData } from '@/lib/validations/auth';
import Link from 'next/link';

export default function ResetPasswordPage() {
  async function onSubmit(data: AuthFormData['reset']) {
    console.log(data); // Replace with your reset password logic
  }

  return (
    <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]">
      <div className="flex flex-col space-y-2 text-center">
        <h1 className="font-semibold text-2xl tracking-tight">
          Reset your password
        </h1>
        <p className="text-muted-foreground text-sm">
          Enter your email address and we will send you a verification code
        </p>
      </div>
      <AuthForm<'reset'> type="reset" onSubmit={onSubmit} />
      <p className="px-8 text-center text-muted-foreground text-sm">
        Remember your password?{' '}
        <Link
          href="/signin"
          className="underline underline-offset-4 hover:text-brand"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
