'use client';

import { AuthForm } from '@/components/auth/auth-form';
import type { AuthFormData } from '@/lib/validations/auth';
import { toast } from '@learnify/design-system/components/ui/sonner';

export default function ResetPasswordTokenPage({
  params,
}: {
  params: { token: string };
}) {
  async function onSubmit(data: AuthFormData['resetWithToken']) {
    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: params.token,
          ...data,
        }),
      });

      if (!response.ok) {
        toast.error('Failed to reset password. Please try again.');
        return;
      }

      toast.success('Password reset successfully');
    } catch (error) {
      toast.error('An unexpected error occurred. Please try again.');
    }
  }

  return (
    <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]">
      <div className="flex flex-col space-y-2 text-center">
        <h1 className="font-semibold text-2xl tracking-tight">
          Reset Password
        </h1>
        <p className="text-muted-foreground text-sm">
          Enter your new password below
        </p>
      </div>
      <AuthForm<'resetWithToken'> type="resetWithToken" onSubmit={onSubmit} />
    </div>
  );
}
