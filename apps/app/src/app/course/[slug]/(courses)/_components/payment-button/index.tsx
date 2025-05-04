'use client';

import { GradientButton } from '@/components/global/gradient-button';
import { usePayment } from '@/hooks/use-payment';
import { useAuthModalContext } from '@/providers/auth-modal-provider';
import { Loader2Icon } from 'lucide-react';
import Script from 'next/script';
import type React from 'react';
import { type JSX, useCallback } from 'react';

/**
 * Define Razorpay types for TypeScript
 */
declare global {
  interface Window {
    // biome-ignore lint/suspicious/noExplicitAny: Razorpay doesn't have official TypeScript definitions
    Razorpay?: any;
  }
}

/**
 * Props for the PaymentButton component
 */
interface PaymentButtonProps {
  /** ID of the course to purchase */
  courseId: string;
  /** Slug of the course for redirection after payment */
  courseSlug: string;
  /** Size of the button */
  size?: 'sm' | 'lg' | 'default' | 'icon';
  /** Additional CSS classes */
  className?: string;
  /** Button content */
  children?: React.ReactNode;
}

/**
 * Payment button component that integrates with Razorpay payment gateway
 *
 * This component handles the entire payment flow with webhook-based verification:
 * 1. Loads the Razorpay script
 * 2. Initiates payment with the backend (reusing existing orders when possible)
 * 3. Opens the Razorpay payment modal
 * 4. Performs client-side verification after completion
 * 5. Polls for webhook confirmation
 * 6. Provides real-time feedback on payment/enrollment status
 */
export const PaymentButton = ({
  courseId,
  courseSlug,
  size = 'lg',
  className = '',
  children = 'Enroll Now',
}: PaymentButtonProps): JSX.Element => {
  const { requireAuth } = useAuthModalContext();

  // Use our payment hook to handle all payment logic
  const {
    isLoading,
    isVerifying,
    isPolling,
    initiatePayment,
    checkRazorpayReady,
  } = usePayment(courseSlug);

  /**
   * Handle payment initiation when user clicks the button
   */
  const handlePayment = useCallback(async (): Promise<void> => {
    // Check if user is authenticated
    if (
      !requireAuth({
        title: 'Sign in to enroll',
        description: 'You need to be signed in to enroll in this course',
        redirectUrl: `/course/${courseSlug}`,
      })
    ) {
      return;
    }

    // Check if Razorpay is available
    if (!checkRazorpayReady()) {
      return;
    }

    // Initiate payment process
    await initiatePayment(courseId);
  }, [courseId, courseSlug, requireAuth, checkRazorpayReady, initiatePayment]);

  return (
    <>
      <Script
        id="razorpay-checkout-script"
        src="https://checkout.razorpay.com/v1/checkout.js"
      />
      <GradientButton
        onClick={handlePayment}
        disabled={isLoading || isVerifying || isPolling}
        size={size}
        className={className}
        aria-label={
          isLoading
            ? 'Processing payment...'
            : isVerifying
              ? 'Verifying payment...'
              : isPolling
                ? 'Confirming enrollment...'
                : 'Enroll in this course'
        }
      >
        {isLoading || isVerifying || isPolling ? (
          <>
            <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />
            {isVerifying
              ? 'Verifying...'
              : isPolling
                ? 'Confirming...'
                : 'Processing...'}
          </>
        ) : (
          children
        )}
      </GradientButton>
    </>
  );
};

export default PaymentButton;
