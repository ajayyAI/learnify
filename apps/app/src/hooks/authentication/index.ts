import {
  type ForgotPasswordFormType,
  ForgotPasswordSchema,
} from '@/components/forms/forgot-password/schema';
import {
  type MagicLinkFormType,
  MagicLinkSchema,
} from '@/components/forms/magic-link/schema';
import {
  type ResetPasswordFormType,
  ResetPasswordSchema,
} from '@/components/forms/reset-password/schema';
import { SignInSchema } from '@/components/forms/sign-in/schema';
import {
  type SignUpFormValues,
  SignUpSchema,
} from '@/components/forms/sign-up/schema';
import type { SocialProvider } from '@/constants/forms';
import { useHydration } from '@/hooks/hydration';
import { authClient, signIn, signUp } from '@/lib/auth-client';
import { useAuthStore } from '@/store/auth';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

/**
 * Authentication configuration options
 */
export interface AuthOptions {
  /**
   * Callback URL to redirect to after successful authentication
   * If not provided, will use the current URL
   */
  callbackURL?: string;

  /**
   * Function to call after successful authentication
   */
  onSuccess?: () => void;

  /**
   * Whether to redirect after successful authentication
   * If false, will not redirect and just call onSuccess
   * @default true
   */
  shouldRedirect?: boolean;
}

export const useAuthSignIn = (options?: AuthOptions) => {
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
  const { initVerification } = useAuthStore();

  const auth = async (email: string, password: string) => {
    try {
      await signIn.email(
        {
          email,
          password,
          callbackURL: getCallbackURL(options?.callbackURL),
        },
        {
          onRequest: () => {
            setIsPending(true);
          },
          onResponse: () => {
            setIsPending(false);
          },
          onSuccess: () => {
            toast.success('Welcome back!');
            reset();

            // Handle success based on options
            if (options?.onSuccess) {
              options.onSuccess();
            }

            // Only redirect if shouldRedirect is true or not specified
            if (options?.shouldRedirect !== false) {
              setTimeout(() => {
                router.push(options?.callbackURL || getCallbackURL('/'));
              }, 500);
            }
          },
          onError: (ctx) => {
            if (ctx.error.status === 403) {
              initVerification(email);

              router.push('/verify-email');
              toast.info('Email verification required', {
                description:
                  'A verification email has been sent to your inbox.',
              });
              return;
            }

            toast.error(ctx.error.message || 'An unexpected error occurred');
          },
        }
      );
    } catch (error) {
      toast.error(handleAuthError(error));
      setIsPending(false);
    }
  };

  const onAuthenticateUser = handleSubmit((values) => {
    auth(values.email, values.password);
  });

  return {
    onAuthenticateUser,
    isPending,
    register,
    errors,
  };
};

export const useAuthSignUp = (options?: AuthOptions) => {
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { initVerification } = useAuthStore();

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
          callbackURL: getCallbackURL(options?.callbackURL),
          role: '',
        },
        {
          onRequest: () => {
            setLoading(true);
          },
          onResponse: () => {
            setLoading(false);
          },
          onSuccess: () => {
            initVerification(values.email);

            // Call onSuccess callback if provided
            if (options?.onSuccess) {
              options.onSuccess();
            }

            // Only redirect if shouldRedirect is true or not specified
            router.push('/verify-email');
            toast.success('Account created successfully', {
              description: 'Verification email has been sent to your inbox.',
            });
          },
          onError: (ctx) => {
            setLoading(false);
            toast.error(ctx.error.message || 'An unexpected error occurred');
          },
        }
      );
    } catch (error) {
      setLoading(false);
      const errorMessage = handleAuthError(error);
      toast.error(errorMessage);
    }
  });

  return {
    register: form.register,
    errors: form.formState.errors,
    onSubmit,
    loading,
    resetState,
    form,
  };
};

export const useVerification = () => {
  const [isResending, setIsResending] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const router = useRouter();
  const isHydrated = useHydration();

  const {
    verification,
    isVerificationActive,
    canResendEmail,
    recordResendAttempt,
    clearVerification,
  } = useAuthStore();

  useEffect(() => {
    if (isHydrated && !isVerificationActive()) {
      clearVerification();
      router.push('/sign-in');
    }
  }, [isHydrated, isVerificationActive, clearVerification, router]);

  useEffect(() => {
    if (!isHydrated) return;

    const updateCooldown = () => {
      const { canResend, timeRemaining } = canResendEmail();
      setCooldownSeconds(canResend ? 0 : timeRemaining || 0);
    };

    updateCooldown();
    const interval = setInterval(updateCooldown, 1000);

    return () => clearInterval(interval);
  }, [isHydrated, canResendEmail]);

  const handleResendEmail = async () => {
    const resendCheck = canResendEmail();
    if (!resendCheck.canResend) {
      if (resendCheck.reason === 'Maximum resend attempts reached') {
        toast.error('Maximum attempts reached', {
          description: 'Please try again later or contact support',
        });
      }
      return;
    }

    if (!verification.email) {
      toast.error('No verification email provided');
      return;
    }

    try {
      setIsResending(true);

      await authClient.sendVerificationEmail({
        email: verification.email,
        callbackURL: getCallbackURL(),
      });

      recordResendAttempt();

      toast.success('Verification email sent', {
        description: 'Please check your inbox',
      });
    } catch (error) {
      toast.error('Failed to resend verification email', {
        description: handleAuthError(error),
      });
    } finally {
      setIsResending(false);
    }
  };

  return {
    email: verification.email,
    isResending,
    cooldownSeconds,
    isButtonDisabled: !isHydrated || isResending || cooldownSeconds > 0,
    getButtonText: () =>
      cooldownSeconds > 0 ? `Resend in ${cooldownSeconds}s` : 'Resend Email',
    handleResendEmail,
    isHydrated,
  };
};

export const useAuthMagicLink = (options?: AuthOptions) => {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const form = useForm<MagicLinkFormType>({
    resolver: zodResolver(MagicLinkSchema),
    defaultValues: { email: '' },
    mode: 'onBlur',
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      setLoading(true);

      await signIn.magicLink(
        {
          email: values.email,
          callbackURL: getCallbackURL(options?.callbackURL),
        },
        {
          onError: (ctx) => {
            toast.error(ctx.error.message || 'An unexpected error occurred');
          },
          onSuccess: () => {
            setSent(true);
            toast.success('Magic link sent successfully! Check your email.');

            // Call onSuccess callback if provided
            if (options?.onSuccess) {
              options.onSuccess();
            }
          },
        }
      );
    } catch (error) {
      const errorMessage = handleAuthError(error);
      toast.error(errorMessage);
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

export const useAuthForgotPassword = () => {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const form = useForm<ForgotPasswordFormType>({
    resolver: zodResolver(ForgotPasswordSchema),
    defaultValues: { email: '' },
    mode: 'onBlur',
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      setLoading(true);
      await authClient.forgetPassword({
        email: values.email,
        redirectTo: getCallbackURL('/reset-password'),
      });
      setSent(true);
      toast.success('Password reset link sent successfully!', {
        description: 'Check your email for the password reset link.',
      });
    } catch (error) {
      const errorMessage = handleAuthError(error);
      toast.error(errorMessage);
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

export const useAuthResetPassword = (token: string) => {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const router = useRouter();

  const form = useForm<ResetPasswordFormType>({
    resolver: zodResolver(ResetPasswordSchema),
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
    mode: 'onBlur',
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      setLoading(true);
      await authClient.resetPassword({
        token,
        newPassword: values.password,
      });
      setSuccess(true);
      toast.success('Password reset successful!');

      setTimeout(() => {
        router.push('/sign-in');
      }, 2000);
    } catch (error) {
      const errorMessage = handleAuthError(error);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  });

  return {
    register: form.register,
    errors: form.formState.errors,
    onSubmit,
    loading,
    success,
    form,
  };
};

export const useAuthSocial = (
  provider: SocialProvider,
  options?: AuthOptions
) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSocialSignIn = async () => {
    try {
      await signIn.social(
        {
          provider,
          callbackURL: getCallbackURL(options?.callbackURL),
        },
        {
          onRequest: () => {
            setError(null);
            setSuccess(null);
            setLoading(true);
          },
          onError: (ctx) => {
            const errorMessage = ctx.error.message || 'Something went wrong';
            setError(errorMessage);
            toast.error(errorMessage);
          },
        }
      );
    } catch (error) {
      const errorMessage = handleAuthError(error);
      setError(errorMessage);
      toast.error(errorMessage);
      setLoading(false);
    }
  };

  const resetState = () => {
    setLoading(false);
    setError(null);
    setSuccess(null);
  };

  return {
    loading,
    error,
    success,
    handleSocialSignIn,
    resetState,
  };
};

export const useAuthSignOut = () => {
  const [isLoading, setIsLoading] = useState(false);

  const handleSignOut = async () => {
    try {
      setIsLoading(true);
      await authClient.signOut({
        fetchOptions: {
          onSuccess: () => {
            toast.success('Signed out successfully');

            // Use window.location for a full page refresh to clear all React state
            window.location.href = '/sign-in';
          },
          onError: (error) => {
            toast.error('Sign out failed', {
              description: handleAuthError(error),
            });
          },
        },
      });
    } catch (error) {
      toast.error('Sign out failed', {
        description: handleAuthError(error),
      });
    } finally {
      setIsLoading(false);
    }
  };

  return {
    handleSignOut,
    isLoading,
  };
};

// * utils * //
const getCallbackURL = (path = ''): string => {
  if (typeof window === 'undefined') {
    return path || '/';
  }

  // If path is provided, use it
  if (path) {
    // Check if it's a full URL or just a path
    if (path.startsWith('http')) {
      return path;
    }

    // Otherwise, it's a path, so normalize it
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${window.location.origin}${normalizedPath}`;
  }

  // If no path is provided, use the current URL
  return window.location.href;
};

const handleAuthError = (error: unknown) => {
  const errorMessage =
    error instanceof Error ? error.message : 'An unexpected error occurred';
  return errorMessage;
};
