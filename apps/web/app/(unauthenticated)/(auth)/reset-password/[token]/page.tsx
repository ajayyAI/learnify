'use client';

import { completePasswordReset } from '@/app/actions/auth/reset-password';
import { AuthForm } from '@/components/auth/auth-form';
import type { AuthFormData } from '@/lib/validations/auth';
import { toast } from '@learnify/design-system/components/ui/sonner';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { use } from 'react';

interface ResetPasswordTokenPageProps {
  params: Promise<{ token: string }>;
}

export default function ResetPasswordTokenPage({
  params,
}: ResetPasswordTokenPageProps) {
  const router = useRouter();
  const { token } = use(params);

  async function onSubmit(data: AuthFormData['resetWithToken']) {
    try {
      const response = await completePasswordReset({
        token,
        newPassword: data.password,
      });

      if (!response.success) {
        const error = response.error as {
          message?: string;
          errors?: Array<{ message: string }>;
        };

        if (error.errors && error.errors.length > 0) {
          for (const err of error.errors) {
            toast.error(err.message);
          }
        } else {
          toast.error(error.message || 'Failed to reset password');
        }
        return;
      }

      toast.success(response.data?.message || 'Password reset successfully');
      router.push('/signin');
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
        <p className="text-muted-foreground text-sm">Enter your new password</p>
      </div>
      <AuthForm type="resetWithToken" onSubmit={onSubmit} />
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
