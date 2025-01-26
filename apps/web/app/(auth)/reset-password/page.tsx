'use client';

import { initiatePasswordReset } from '@/app/(server)/actions/auth/reset-password';
import { AuthForm } from '@/components/auth/auth-form';
import { handleApiResponse } from '@/lib/utils/handle-api-response';
import type { AuthFormData } from '@/lib/validations/auth';
import { Button } from '@learnify/design-system/components/ui/button';
import { Card, CardContent } from '@learnify/design-system/components/ui/card';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { Mail } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

const INITIAL_COUNTDOWN = 30;
const RESEND_COOLDOWN = 60;
const MAX_RESEND_ATTEMPTS = 3;
const RESET_AFTER_HOURS = 12;
const RESEND_KEY_PREFIX = 'passwordReset_';

interface ResendState {
  lastResendTime: number;
  attempts: number;
  firstAttemptTime: number;
}

export default function ResetPasswordPage() {
  const [isEmailSent, setIsEmailSent] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [isResending, setIsResending] = useState(false);
  const [countdown, setCountdown] = useState(INITIAL_COUNTDOWN);
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    if (!userEmail) return;

    const resendKey = RESEND_KEY_PREFIX + userEmail;
    const stored = localStorage.getItem(resendKey);

    if (stored) {
      const state: ResendState = JSON.parse(stored);
      const timeDiff = Date.now() - state.lastResendTime;
      const hoursSinceFirstAttempt =
        (Date.now() - state.firstAttemptTime) / (1000 * 60 * 60);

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
  }, [userEmail]);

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

  const handleResendReset = async () => {
    if (countdown > 0 || !userEmail || attempts >= MAX_RESEND_ATTEMPTS) return;

    try {
      setIsResending(true);
      const response = await initiatePasswordReset(userEmail);

      const success = handleApiResponse(response, {
        successMessage: 'Password reset email has been resent',
        onSuccess: () => {
          const newAttempts = attempts + 1;
          setAttempts(newAttempts);

          const resendKey = RESEND_KEY_PREFIX + userEmail;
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
    return 'Resend reset email';
  };

  async function onSubmit(data: AuthFormData['reset']) {
    try {
      const resendKey = RESEND_KEY_PREFIX + data.email;
      const stored = localStorage.getItem(resendKey);

      if (stored) {
        const state: ResendState = JSON.parse(stored);
        const hoursSinceFirstAttempt =
          (Date.now() - state.firstAttemptTime) / (1000 * 60 * 60);

        if (
          hoursSinceFirstAttempt < RESET_AFTER_HOURS &&
          state.attempts >= MAX_RESEND_ATTEMPTS
        ) {
          const hoursRemaining = Math.ceil(
            RESET_AFTER_HOURS - hoursSinceFirstAttempt
          );
          toast.error(
            `Too many reset attempts. Please try again in ${hoursRemaining} hours.`
          );
          return;
        }

        if (hoursSinceFirstAttempt >= RESET_AFTER_HOURS) {
          localStorage.removeItem(resendKey);
        }
      }

      const response = await initiatePasswordReset(data.email);
      handleApiResponse(response, {
        onSuccess: () => {
          setUserEmail(data.email);
          setIsEmailSent(true);
          const state: ResendState = {
            lastResendTime: Date.now(),
            attempts: 1,
            firstAttemptTime: Date.now(),
          };
          localStorage.setItem(resendKey, JSON.stringify(state));
          setCountdown(RESEND_COOLDOWN);
        },
      });
    } catch (_error) {
      toast.error('An unexpected error occurred. Please try again.');
    }
  }

  if (isEmailSent) {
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
                  We sent a password reset link to <br />
                  <span className="font-medium text-foreground">
                    {userEmail}
                  </span>
                </p>
                <p className="text-muted-foreground text-sm">
                  Please check your email and click on the link to reset your
                  password.
                </p>
              </div>

              <Button
                className="w-full"
                onClick={handleResendReset}
                disabled={
                  isResending ||
                  countdown > 0 ||
                  attempts >= MAX_RESEND_ATTEMPTS
                }
              >
                {getResendButtonText()}
              </Button>

              <Button
                variant="link"
                className="text-muted-foreground text-sm"
                onClick={() => setIsEmailSent(false)}
              >
                Try different email
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]">
      <div className="flex flex-col space-y-2 text-center">
        <h1 className="font-semibold text-2xl tracking-tight">
          Reset your password
        </h1>
        <p className="text-muted-foreground text-sm">
          Enter your email address and we will send you a reset link
        </p>
      </div>
      <AuthForm<'reset'> type="reset" onSubmit={onSubmit} />
      <p className="px-8 text-center text-muted-foreground text-sm">
        Remember your password?{' '}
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
