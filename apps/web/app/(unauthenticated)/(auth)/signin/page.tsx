'use client';

import { signIn } from '@/app/actions/auth/signin';
import { AuthForm } from '@/components/auth/auth-form';
import { GoogleAuthButton } from '@/components/auth/google-auth-button';
import { useSession } from '@/hooks/use-session';
import { handleApiResponse } from '@/lib/utils/handle-api-response';
import type { AuthFormData } from '@/lib/validations/auth';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { UserRole } from '@learnify/types';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

export default function SignInPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { mutate: mutateSession } = useSession();

  useEffect(() => {
    const error = searchParams.get('error');
    if (error === 'google-auth-failed') {
      toast.error('Google authentication failed. Please try again.');
    }
  }, [searchParams]);

  async function onSubmit(data: AuthFormData['login']) {
    try {
      const response = await signIn(data);
      handleApiResponse(response, {
        successMessage: 'Login successful',
        onSuccess: async () => {
          // First update the session
          await mutateSession();

          // Then redirect
          if (response.data?.user?.role === UserRole.ADMIN) {
            router.push('/admin');
          } else if (response.data?.user?.role === UserRole.INSTRUCTOR) {
            router.push('/instructor');
          } else {
            router.push('/');
          }
        },
      });
    } catch (_error) {
      toast.error('An unexpected error occurred. Please try again.');
    }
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
        <GoogleAuthButton />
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
