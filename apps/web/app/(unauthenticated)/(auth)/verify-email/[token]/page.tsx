'use client';

import { verifyToken } from '@/app/actions/auth/verify-token';
import { Icons } from '@/components/icons';
import { Button } from '@learnify/design-system/components/ui/button';
import { toast } from '@learnify/design-system/components/ui/sonner';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { use } from 'react';

interface VerifyEmailPageProps {
  params: Promise<{ token: string }>;
  searchParams: { [key: string]: string | string[] | undefined };
}

export default function VerifyEmailPage({ params }: VerifyEmailPageProps) {
  const router = useRouter();
  const [isVerifying, setIsVerifying] = useState(true);
  const [isVerified, setIsVerified] = useState(false);
  const { token } = use(params);

  useEffect(() => {
    let mounted = true;

    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
    async function verify() {
      if (!mounted) return;

      try {
        const response = await verifyToken(token);

        if (!mounted) return;

        if (!response?.success) {
          if (response?.error) {
            toast.error(response.error.message);
          } else {
            toast.error('Failed to verify email. Please try again.');
          }
          setIsVerified(false);
          return;
        }

        toast.success(response.data?.message || 'Email verified successfully');
        setIsVerified(true);
        // Redirect to signin page after 3 seconds
        const timeout = setTimeout(() => {
          if (mounted) {
            router.push('/signin');
          }
        }, 3000);

        return () => clearTimeout(timeout);
      } catch (_error) {
        if (mounted) {
          toast.error('An unexpected error occurred. Please try again.');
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
    };
  }, [token, router]);

  const handleRetry = async () => {
    setIsVerifying(true);
    setIsVerified(false);
    try {
      const response = await verifyToken(token);
      if (!response?.success) {
        if (response?.error) {
          toast.error(response.error.message);
        } else {
          toast.error('Failed to verify email. Please try again.');
        }
        setIsVerified(false);
        return;
      }

      toast.success(response.data?.message || 'Email verified successfully');
      setIsVerified(true);
      setTimeout(() => {
        router.push('/signin');
      }, 3000);
    } catch (_error) {
      toast.error('An unexpected error occurred. Please try again.');
      setIsVerified(false);
    } finally {
      setIsVerifying(false);
    }
  };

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
              : 'Failed to verify your email address.'}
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
          <Button onClick={handleRetry}>Try Again</Button>
        )}

        {isVerified && (
          <p className="text-center text-muted-foreground text-sm">
            Redirecting to sign in page...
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
          <Button variant="outline" className="w-full">
            Go to Sign In
          </Button>
        </Link>
      </div>
    </div>
  );
}
