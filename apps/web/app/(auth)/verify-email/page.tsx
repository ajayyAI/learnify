'use client';

import { resendVerification } from '@/app/(server)/actions/auth/resend-verification';
import { handleApiResponse } from '@/lib/utils/handle-api-response';
import { Button } from '@learnify/design-system/components/ui/button';
import { Card, CardContent } from '@learnify/design-system/components/ui/card';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { Mail } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';

const INITIAL_COUNTDOWN = 30; // Initial 30 second countdown
const RESEND_COOLDOWN = 60; // 60 seconds between resends
const MAX_RESEND_ATTEMPTS = 3;
const RESET_AFTER_HOURS = 3;
const RESEND_KEY_PREFIX = 'emailVerification_';

interface ResendState {
  lastResendTime: number;
  attempts: number;
  firstAttemptTime: number;
}

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isResending, setIsResending] = useState(false);
  const [countdown, setCountdown] = useState(INITIAL_COUNTDOWN);
  const [attempts, setAttempts] = useState(0);
  const email = searchParams.get('email');

  useEffect(() => {
    if (!email) return;

    const resendKey = RESEND_KEY_PREFIX + email;
    const stored = localStorage.getItem(resendKey);

    if (stored) {
      const state: ResendState = JSON.parse(stored);
      const timeDiff = Date.now() - state.lastResendTime;
      const hoursSinceFirstAttempt =
        (Date.now() - state.firstAttemptTime) / (1000 * 60 * 60);

      // Reset if it's been more than RESET_AFTER_HOURS since first attempt
      if (hoursSinceFirstAttempt >= RESET_AFTER_HOURS) {
        localStorage.removeItem(resendKey);
        setAttempts(0);
        setCountdown(INITIAL_COUNTDOWN);
        return;
      }

      const remainingTime = Math.max(
        0,
        RESEND_COOLDOWN - Math.floor(timeDiff / 1000)
      );
      setCountdown(remainingTime || INITIAL_COUNTDOWN);
      setAttempts(state.attempts);
    }
  }, [email]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [countdown]);

  const handleResendVerification = async () => {
    if (countdown > 0 || !email || attempts >= MAX_RESEND_ATTEMPTS) return;

    try {
      setIsResending(true);
      const response = await resendVerification({ email });

      const success = handleApiResponse(response, {
        successMessage: 'Verification email has been resent',
        onSuccess: () => {
          const newAttempts = attempts + 1;
          setAttempts(newAttempts);

          // Store resend state with email-specific key
          const resendKey = RESEND_KEY_PREFIX + email;
          const state: ResendState = {
            lastResendTime: Date.now(),
            attempts: newAttempts,
            firstAttemptTime:
              attempts === 0
                ? Date.now()
                : JSON.parse(localStorage.getItem(resendKey) || '{}')
                    .firstAttemptTime,
          };
          localStorage.setItem(resendKey, JSON.stringify(state));

          setCountdown(RESEND_COOLDOWN);
        },
      });

      if (!success) {
        setCountdown(0);
      }
    } catch (_error) {
      toast.error('An unexpected error occurred. Please try again.');
      setCountdown(0);
    } finally {
      setIsResending(false);
    }
  };

  const getResendButtonText = () => {
    if (attempts >= MAX_RESEND_ATTEMPTS) {
      return 'Maximum resend attempts reached';
    }
    if (countdown > 0) {
      return `Resend available in ${countdown}s`;
    }
    if (isResending) {
      return 'Sending...';
    }
    return 'Resend verification email';
  };

  if (!email) {
    router.push('/signin');
    return null;
  }

  return (
    <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]">
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col items-center justify-center space-y-4 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <Mail className="h-6 w-6 text-primary" />
            </div>
            <div className="space-y-2">
              <h3 className="font-semibold text-2xl tracking-tight">
                Check your email
              </h3>
              <p className="text-muted-foreground text-sm">
                We sent a verification link to <br />
                <span className="font-medium text-foreground">{email}</span>
              </p>
              <p className="text-muted-foreground text-sm">
                Please check your email and click on the verification link to
                continue.
              </p>
            </div>

            <Button
              className="w-full"
              onClick={handleResendVerification}
              disabled={
                isResending || countdown > 0 || attempts >= MAX_RESEND_ATTEMPTS
              }
            >
              {getResendButtonText()}
            </Button>

            <Button
              variant="link"
              className="text-muted-foreground text-sm"
              onClick={() => router.push('/signin')}
            >
              Back to sign in
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmailContent />
    </Suspense>
  );
}
