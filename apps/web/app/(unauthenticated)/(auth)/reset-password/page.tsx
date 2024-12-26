'use client';

import { initiatePasswordReset } from '@/app/actions/auth/reset-password';
import { AuthForm } from '@/components/auth/auth-form';
import type { AuthFormData } from '@/lib/validations/auth';
import { toast } from '@learnify/design-system/components/ui/sonner';
import Link from 'next/link';

export default function ResetPasswordPage() {
  async function onSubmit(data: AuthFormData['reset']) {
    try {
      const response = await initiatePasswordReset(data.email);

      if (!response.success) {
        toast.error(
          (response.error as { message?: string })?.message ||
            'Failed to initiate password reset'
        );
        return;
      }

      toast.success(
        response.data?.message || 'Password reset instructions sent'
      );
    } catch (_error) {
      toast.error('An unexpected error occurred. Please try again.');
    }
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
