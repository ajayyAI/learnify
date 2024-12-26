'use client';

import { signUp } from '@/app/actions/auth/signup';
import { AuthForm } from '@/components/auth/auth-form';
import { GoogleAuthButton } from '@/components/auth/google-auth-button';
import type { AuthFormData } from '@/lib/validations/auth';
import { toast } from '@learnify/design-system/components/ui/sonner';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

export default function SignUpPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const error = searchParams.get('error');
    if (error === 'google-auth-failed') {
      toast.error('Google authentication failed. Please try again.');
    }
  }, [searchParams]);

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  async function onSubmit(data: AuthFormData['register']) {
    try {
      const response = await signUp(data);

      if (!response?.success) {
        if (response?.error) {
          if (Array.isArray(response.error.errors)) {
            for (const error of response.error.errors) {
              toast.error(error.message);
            }
          } else {
            toast.error(response.error.message);
          }
        } else {
          toast.error(
            response.error?.message ||
              'An unexpected error occurred. Please try again.'
          );
        }
        return;
      }

      toast.success(response.data?.message || 'Registration successful');
      router.push('/signin');
    } catch (_error) {
      toast.error('An unexpected error occurred. Please try again.');
    }
  }

  return (
    <div className="mx-auto flex w-full flex-col justify-center space-y-5 sm:w-[350px]">
      <div className="flex flex-col space-y-2 text-center">
        <h1 className="font-semibold text-2xl tracking-tight">
          Create an account
        </h1>
        <p className="text-muted-foreground text-sm">
          Enter your details below to create your account
        </p>
      </div>
      <div className="grid gap-6">
        <AuthForm<'register'> type="register" onSubmit={onSubmit} />
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">Or</span>
          </div>
        </div>
        <GoogleAuthButton />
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
          href="/signin"
          className="underline underline-offset-4 hover:text-brand"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
