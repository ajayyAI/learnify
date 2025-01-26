'use client';

import { completePasswordReset } from '@/app/(server)/actions/auth/reset-password';
import { AuthForm } from '@/components/auth/auth-form';
import { handleApiResponse } from '@/lib/utils/handle-api-response';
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
      handleApiResponse(response, {
        successMessage: 'Password reset successfully',
        onSuccess: () => router.push('/signin'),
      });
    } catch (_error) {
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
      <AuthForm type="resetWithToken" onSubmit={onSubmit} />
      <p className="px-8 text-center text-muted-foreground text-sm">
        <Link
          href="/signin"
          className="underline underline-offset-4 hover:text-brand"
        >
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
