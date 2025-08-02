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
import { toast } from '@/components/ui/sonner';
import type { SocialProvider } from '@/constants/forms';
import { useHydration } from '@/hooks/hydration';
import { authClient, signIn, signUp } from '@/lib/auth/auth-client';
import { refreshSession } from '@/lib/auth/refresh-session';
import { getBetterAuthErrorInfo } from '@/lib/errors/better-auth-errors';
import { useAuthStore } from '@/store/auth';
import { zodResolver } from '@hookform/resolvers/zod';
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
          onSuccess: async () => {
            await refreshSession();
            toast.success('Welcome back!');
            reset();

            // Handle success based on options
            if (options?.onSuccess) {
              options.onSuccess();
            }

            // Only redirect if shouldRedirect is true or not specified
            if (options?.shouldRedirect !== false) {
              // Use replace for smoother navigation without page reload
              router.replace(options?.callbackURL || getCallbackURL('/'));
            }
          },
          onError: (ctx) => {
            const errorInfo = getBetterAuthErrorInfo(ctx);

            // Handle email verification specifically
            if (
              ctx.error.status === 403 ||
              ctx.error.code === 'EMAIL_NOT_VERIFIED'
            ) {
              initVerification(email);
              router.push('/verify-email');
              toast.info(errorInfo.title, {
                description:
                  errorInfo.action ||
                  'A verification email has been sent to your inbox.',
              });
              return;
            }

            // Show user-friendly error message
            toast.error(errorInfo.title, {
              description: errorInfo.action,
            });
          },
        }
      );
    } catch (error) {
      const errorInfo = getBetterAuthErrorInfo(error);
      toast.error(errorInfo.title, {
        description: errorInfo.action,
      });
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
          onSuccess: async () => {
            await refreshSession();
            initVerification(values.email);

            // Call onSuccess callback if provided
            if (options?.onSuccess) {
              options.onSuccess();
            }

            // Only redirect if shouldRedirect is true or not specified
            router.replace('/verify-email');
            toast.success('Account created successfully', {
              description: 'Verification email has been sent to your inbox.',
            });
          },
          onError: (ctx) => {
            setLoading(false);
            const errorInfo = getBetterAuthErrorInfo(ctx);
            toast.error(errorInfo.title, {
              description: errorInfo.action,
            });
          },
        }
      );
    } catch (error) {
      setLoading(false);
      const errorInfo = getBetterAuthErrorInfo(error);
      toast.error(errorInfo.title, {
        description: errorInfo.action,
      });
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
      router.replace('/sign-in');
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
      const errorInfo = getBetterAuthErrorInfo(error);
      toast.error('Failed to resend verification email', {
        description: errorInfo.message,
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
            const errorInfo = getBetterAuthErrorInfo(ctx);
            toast.error(errorInfo.title, {
              description: errorInfo.action,
            });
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
      const errorInfo = getBetterAuthErrorInfo(error);
      toast.error(errorInfo.title, {
        description: errorInfo.action,
      });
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
      const errorInfo = getBetterAuthErrorInfo(error);
      toast.error(errorInfo.title, {
        description: errorInfo.action,
      });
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
        router.replace('/sign-in');
      }, 2000);
    } catch (error) {
      const errorInfo = getBetterAuthErrorInfo(error);
      toast.error(errorInfo.title, {
        description: errorInfo.action,
      });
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
          callbackURL: getCallbackURL(
            `/callback?returnUrl=${encodeURIComponent(
              options?.callbackURL || '/'
            )}`
          ),
          errorCallbackURL: getCallbackURL('/error'),
          newUserCallbackURL: getCallbackURL('/welcome'),
        },
        {
          onRequest: () => {
            setError(null);
            setSuccess(null);
            setLoading(true);
          },
          onError: (ctx) => {
            const errorInfo = getBetterAuthErrorInfo(ctx);
            setError(errorInfo.message);
            toast.error(errorInfo.title, {
              description: errorInfo.action,
            });
          },
        }
      );
    } catch (error) {
      const errorInfo = getBetterAuthErrorInfo(error);
      setError(errorInfo.message);
      toast.error(errorInfo.title, {
        description: errorInfo.action,
      });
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
            // Clear any client-side storage
            if (typeof window !== 'undefined') {
              localStorage.removeItem('auth-session');
              sessionStorage.removeItem('auth-session');
            }

            toast.success('Signed out successfully');

            // Use window.location.replace for better cache clearing
            window.location.replace('/sign-in');
          },
          onError: (error) => {
            const errorInfo = getBetterAuthErrorInfo(error);
            toast.error('Sign out failed', {
              description: errorInfo.message,
            });

            // Even if sign out fails on server, clear client state
            if (typeof window !== 'undefined') {
              localStorage.removeItem('auth-session');
              sessionStorage.removeItem('auth-session');
              window.location.replace('/sign-in');
            }
          },
        },
      });
    } catch (error) {
      const errorInfo = getBetterAuthErrorInfo(error);
      toast.error('Sign out failed', {
        description: errorInfo.message,
      });

      // Clear client state even on error
      if (typeof window !== 'undefined') {
        localStorage.removeItem('auth-session');
        sessionStorage.removeItem('auth-session');
        window.location.replace('/sign-in');
      }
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

  // 1. If explicit path is provided, use it
  if (path) {
    // Check if it's a full URL or just a path
    if (path.startsWith('http')) {
      return path;
    }

    // Otherwise, it's a path, so normalize it
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${window.location.origin}${normalizedPath}`;
  }

  // 2. Check URL search params for callback URL (from middleware redirect)
  const params = new URLSearchParams(window.location.search);
  const callbackUrl = params.get('callbackUrl');
  if (callbackUrl) {
    // If it's already a full URL, return as-is
    if (callbackUrl.startsWith('http')) {
      return callbackUrl;
    }
    // Otherwise, construct full URL
    return `${window.location.origin}${callbackUrl}`;
  }

  // 3. Default fallback to home page
  return `${window.location.origin}/`;
};
