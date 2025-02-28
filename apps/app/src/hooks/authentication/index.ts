import {
  type MagicLinkFormType,
  MagicLinkSchema,
} from '@/components/forms/magic-link/schema';
import { SignInSchema } from '@/components/forms/sign-in/schema';
import {
  type SignUpFormValues,
  SignUpSchema,
} from '@/components/forms/sign-up/schema';
import { authClient, signUp } from '@/lib/auth-client';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

export const useAuthSignIn = () => {
  const {
    register,
    formState: { errors },
    reset,
    handleSubmit,
  } = useForm<z.infer<typeof SignInSchema>>({
    resolver: zodResolver(SignInSchema),
    mode: 'onBlur',
  });

  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  const dummyAuth = async (email: string, password: string) => {
    setIsPending(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsPending(false);

    if (email === 'user@example.com' && password === 'password123') {
      reset();
      toast('Success', {
        description: 'Welcome back!',
      });
      router.push('/callback/sign-in');
    } else {
      toast('Error', {
        description: 'Email or password is incorrect. Please try again.',
      });
    }
  };

  const onAuthenticateUser = handleSubmit((values) => {
    dummyAuth(values.email, values.password);
  });

  return {
    onAuthenticateUser,
    isPending,
    register,
    errors,
  };
};

export const useAuthSignUp = () => {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const form = useForm<SignUpFormValues>({
    resolver: zodResolver(SignUpSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
    },
    mode: 'onBlur',
  });

  const resetState = () => {
    setLoading(false);
    form.reset();
  };

  const onSubmit = form.handleSubmit(async (values: SignUpFormValues) => {
    try {
      setLoading(true);

      await signUp.email(
        {
          name: values.name,
          email: values.email,
          password: values.password,
          callbackURL: 'http://localhost:3005',
        },
        {
          onRequest: () => {
            setLoading(true);
          },
          onResponse: () => {
            setLoading(false);
          },
          onSuccess: () => {
            router.push('/verify-email');
            toast.success('Account created successfully', {
              description: 'Verification email has been sent to your inbox.',
            });
          },
          // biome-ignore lint/suspicious/noExplicitAny: <explanation>
          onError: (ctx: any) => {
            setLoading(false);
            toast.error(ctx.error.message || 'An unexpected error occurred');
          },
        }
      );
    } catch (_error) {
      setLoading(false);
      toast.error('An unexpected error occurred');
    }
  });

  return {
    register: form.register,
    errors: form.formState.errors,
    onSubmit,
    loading,
    form,
    resetState,
  };
};

export const useResendVerificationEmail = () => {
  const [isResending, setIsResending] = useState(false);

  const resendVerificationEmail = async () => {
    try {
      setIsResending(true);

      await authClient.sendVerificationEmail({
        email: 'user@example.com',
        callbackURL: 'http://localhost:3005',
      });

      toast.success('Verification email sent', {
        description: 'Please check your inbox',
      });
      // biome-ignore lint/suspicious/noExplicitAny: <explanation>
    } catch (error: any) {
      toast.error(error?.message || 'Failed to resend verification email.');
    } finally {
      setIsResending(false);
    }
  };

  return { isResending, resendVerificationEmail };
};

export const useAuthMagicLink = () => {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const form = useForm<MagicLinkFormType>({
    resolver: zodResolver(MagicLinkSchema),
    defaultValues: { email: '' },
    mode: 'onBlur',
  });

  const onSubmit = form.handleSubmit(async (_values) => {
    try {
      setLoading(true);
      await new Promise((resolve) => setTimeout(resolve, 1000));
      setSent(true);
      toast.success('Magic link sent successfully! Check your email.');
      // biome-ignore lint/suspicious/noExplicitAny: <explanation>
    } catch (error: any) {
      toast.error(error.message || 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  });

  const resetState = () => {
    setLoading(false);
    setSent(false);
    form.reset();
  };

  return {
    register: form.register,
    errors: form.formState.errors,
    onSubmit,
    loading,
    sent,
    resetState,
    form,
  };
};
