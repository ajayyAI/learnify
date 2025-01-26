'use client';

import { verifyEmail } from '@/app/(server)/actions/auth/verify-email';
import { Icons } from '@/components/icons';
import { handleApiResponse } from '@/lib/utils/handle-api-response';
import { Button } from '@learnify/design-system/components/ui/button';
import { toast } from '@learnify/design-system/components/ui/sonner';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { use } from 'react';

interface VerifyEmailPageProps {
  params: Promise<{ token: string }>;
  searchParams: { [key: string]: string | string[] | undefined };
}

const REDIRECT_DELAY = 3000; // 3 seconds

export default function VerifyEmailPage({ params }: VerifyEmailPageProps) {
  const router = useRouter();
  const [isVerifying, setIsVerifying] = useState(true);
  const [isVerified, setIsVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [redirectCountdown, setRedirectCountdown] = useState(
    REDIRECT_DELAY / 1000
  );
  const { token } = use(params);

  const redirectToSignIn = useCallback(
    (timeoutRef: { current?: NodeJS.Timeout }, startCountdown = true) => {
      if (startCountdown) {
        const countdownInterval = setInterval(() => {
          setRedirectCountdown((prev) => {
            if (prev <= 1) {
              clearInterval(countdownInterval);
            }
            return prev - 1;
          });
        }, 1000);

        // Cleanup interval on component unmount
        setTimeout(() => clearInterval(countdownInterval), REDIRECT_DELAY);
      }

      timeoutRef.current = setTimeout(() => {
        router.push('/signin');
      }, REDIRECT_DELAY);
    },
    [router]
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    let mounted = true;
    const timeoutRef = { current: undefined };

    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
    async function verify() {
      if (!mounted) return;

      try {
        if (!token) {
          throw new Error('Invalid verification token');
        }

        const response = await verifyEmail(token);
        if (!mounted) return;

        const success = handleApiResponse(response, {
          successMessage: 'Email verified successfully',
          onSuccess: () => {
            if (mounted) {
              redirectToSignIn(timeoutRef);
            }
          },
        });

        if (mounted) {
          setIsVerified(success);
          if (!success) {
            setError('Failed to verify email. Please try again.');
          }
        }
      } catch (error) {
        if (mounted) {
          const errorMessage =
            error instanceof Error
              ? error.message
              : 'An unexpected error occurred';
          toast.error(errorMessage);
          setError(errorMessage);
          setIsVerified(false);
        }
      } finally {
        if (mounted) {
          setIsVerifying(false);
        }
      }
    }

    verify();

    return () => {
      mounted = false;
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [token, router, redirectToSignIn]);

  const handleRetry = async () => {
    setIsVerifying(true);
    setError(null);
    const timeoutRef = { current: undefined };

    try {
      if (!token) {
        throw new Error('Invalid verification token');
      }

      const response = await verifyEmail(token);

      const success = handleApiResponse(response, {
        successMessage: 'Email verified successfully',
        onSuccess: () => {
          setRedirectCountdown(REDIRECT_DELAY / 1000);
          redirectToSignIn(timeoutRef);
        },
      });

      setIsVerified(success);
      if (!success) {
        setError('Failed to verify email. Please try again.');
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'An unexpected error occurred';
      toast.error(errorMessage);
      setError(errorMessage);
      setIsVerified(false);
    } finally {
      setIsVerifying(false);
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  };

  if (!token) {
    router.push('/signin');
    return null;
  }

  return (
    <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]">
      <div className="flex flex-col space-y-2 text-center">
        <h1 className="font-semibold text-2xl tracking-tight">
          Email Verification
        </h1>
        <p className="text-muted-foreground text-sm">
          {isVerifying
            ? 'Verifying your email address...'
            : isVerified
              ? 'Your email has been verified successfully!'
              : error || 'Failed to verify your email address.'}
        </p>
      </div>

      <div className="grid gap-6">
        <div className="flex justify-center">
          {isVerifying ? (
            <Icons.spinner className="h-6 w-6 animate-spin" />
          ) : isVerified ? (
            <Icons.check className="h-6 w-6 text-green-500" />
          ) : (
            <Icons.x className="h-6 w-6 text-destructive" />
          )}
        </div>

        {!isVerifying && !isVerified && (
          <Button onClick={handleRetry} disabled={isVerifying}>
            {isVerifying ? (
              <>
                <Icons.spinner className="mr-2 h-4 w-4 animate-spin" />
                Verifying...
              </>
            ) : (
              'Try Again'
            )}
          </Button>
        )}

        {isVerified && (
          <p className="text-center text-muted-foreground text-sm">
            Redirecting to sign in page in {redirectCountdown} seconds...
          </p>
        )}

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">Or</span>
          </div>
        </div>

        <Link href="/signin">
          <Button variant="outline" className="w-full" disabled={isVerifying}>
            Go to Sign In
          </Button>
        </Link>
      </div>
    </div>
  );
}
