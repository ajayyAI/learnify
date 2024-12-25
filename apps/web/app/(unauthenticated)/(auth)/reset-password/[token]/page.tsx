'use client';

import { AuthForm, type FormData } from '@/components/auth/auth-form';

export default function ResetPasswordTokenPage({
  params,
}: {
  params: { token: string };
}) {
  async function onSubmit(data: FormData) {
    try {
      await fetch('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ ...data, token: params.token }),
      });
      // Add success handling
      alert('Password reset successfully!');
      // You can also redirect the user to a new page or perform any other desired action
    } catch (error) {
      // Add error handling
      if (error instanceof Error) {
        alert(`Error resetting password: ${error.message}`);
      } else {
        alert('An unknown error occurred while resetting password');
      }
    }
  }

  return (
    <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]">
      <div className="flex flex-col space-y-2 text-center">
        <h1 className="font-semibold text-2xl tracking-tight">
          Create new password
        </h1>
        <p className="text-muted-foreground text-sm">
          Enter your new password below
        </p>
      </div>
      <AuthForm type="resetWithToken" onSubmit={onSubmit} />
    </div>
  );
}
