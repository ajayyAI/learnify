'use client';

import { GradientButton } from '@/components/global/gradient-button';
import { usePayment } from '@/hooks/use-payment';
import { useAuthModalContext } from '@/providers/auth-modal-provider';
import { Loader2Icon } from 'lucide-react';
import Script from 'next/script';
import type React from 'react';
import type { ReactNode } from 'react';
import { type ButtonHTMLAttributes, useCallback, useState } from 'react';

/**
 * Define Razorpay types for TypeScript
 */
declare global {
  interface Window {
    Razorpay?: {
      new (options: RazorpayOptions): RazorpayInstance;
    };
  }

  interface RazorpayOptions {
    key: string | undefined;
    amount: number;
    currency: string;
    name: string;
    description: string;
    order_id: string;
    handler: (response: RazorpayResponse) => void;
    prefill?: {
      name?: string;
      email?: string;
      contact?: string;
    };
    theme?: {
      color: string;
    };
    modal?: {
      ondismiss: () => void;
    };
  }

  interface RazorpayInstance {
    open: () => void;
    on: (event: string, callback: () => void) => void;
  }

  interface RazorpayResponse {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  }
}

/**
 * Props for the PaymentButton component
 */
interface PaymentButtonProps
  extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'onClick' | 'disabled' | 'aria-label'
  > {
  /** ID of the course to purchase */
  courseId: string;
  /** Slug of the course for redirection after payment */
  courseSlug: string;
  /** Size of the button */
  size?: 'sm' | 'lg' | 'default' | 'icon';
  /** Button content */
  children?: ReactNode;
}

/**
 * Enrollment button component that handles both free and paid course enrollment
 *
 * This component handles the entire enrollment flow:
 * 1. For free courses: Direct enrollment with immediate confirmation
 * 2. For paid courses: Payment flow with Razorpay integration and webhook verification
 * 3. Loads the Razorpay script only when user is authenticated and course is paid
 * 4. Provides real-time feedback on enrollment/payment status
 */
export const PaymentButton = ({
  courseId,
  courseSlug,
  size = 'lg',
  className = '',
  children = 'Enroll Now',
  ...props
}: PaymentButtonProps): React.ReactElement => {
  const { requireAuth, isAuthenticated } = useAuthModalContext();
  const [_, setScriptLoaded] = useState(false);

  // Use our payment hook to handle all payment logic
  const {
    isLoading,
    isVerifying,
    isPolling,
    isInitiating,
    initiatePayment,
    checkRazorpayReady,
    cancelPayment,
  } = usePayment({ courseId, courseSlug });

  /**
   * Handle enrollment when user clicks the button
   */
  const handleEnrollment = useCallback(async (): Promise<void> => {
    try {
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

      // For paid courses, check if Razorpay is available
      // For free courses, this check will be skipped in the hook
      if (!checkRazorpayReady()) {
        // This will only fail for paid courses, free courses will proceed
        return;
      }

      // Initiate enrollment process (handles both free and paid courses)
      await initiatePayment(courseId);
    } catch (error) {
      // Reset the state on any error
      cancelPayment();
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.error('Enrollment failed:', error);
    }
  }, [
    courseId,
    courseSlug,
    requireAuth,
    checkRazorpayReady,
    initiatePayment,
    cancelPayment,
  ]);

  // Determine button state
  const isDisabled = isLoading || isVerifying || isPolling || isInitiating;

  // Get button text based on current state
  const getButtonText = (): ReactNode => {
    if (isVerifying) return 'Verifying...';
    if (isPolling) return 'Confirming...';
    if (isInitiating) return 'Processing...';
    if (isLoading) return 'Processing...';
    return children;
  };

  // Get aria-label for accessibility
  const getAriaLabel = (): string => {
    if (isVerifying) return 'Verifying payment...';
    if (isPolling) return 'Confirming enrollment...';
    if (isInitiating || isLoading) return 'Processing payment...';
    return 'Enroll in this course';
  };

  return (
    <>
      {/* Only load Razorpay script when user is authenticated */}
      {isAuthenticated && (
        <Script
          id="razorpay-checkout-script"
          src="https://checkout.razorpay.com/v1/checkout.js"
          strategy="lazyOnload"
          onLoad={() => setScriptLoaded(true)}
          onError={() => {
            // biome-ignore lint/suspicious/noConsole: <explanation>
            console.error('Failed to load Razorpay script');
            setScriptLoaded(false);
          }}
        />
      )}
      <GradientButton
        onClick={handleEnrollment}
        disabled={isDisabled}
        size={size}
        className={className}
        aria-label={getAriaLabel()}
        {...props}
      >
        {isDisabled ? (
          <>
            <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />
            {getButtonText()}
          </>
        ) : (
          getButtonText()
        )}
      </GradientButton>
    </>
  );
};

export default PaymentButton;
