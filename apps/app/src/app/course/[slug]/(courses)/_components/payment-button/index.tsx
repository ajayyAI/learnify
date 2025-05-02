'use client';

import { GradientButton } from '@/components/global/gradient-button';
import { useSession } from '@/lib/auth-client';
import { useAuthModalContext } from '@/providers/auth-modal-provider';
import { initiatePayment, verifyPayment } from '@/services/payment-service';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { Loader2Icon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Script from 'next/script';
import type React from 'react';
import { type JSX, useCallback, useEffect, useState } from 'react';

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
 * RazorpayResponse interface for payment handler
 */
interface RazorpayResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

/**
 * Razorpay payment data from backend
 */
interface RazorpayData {
  amount: number;
  currency: string;
  orderId: string;
}

/**
 * Course data from backend
 */
interface CourseData {
  id: string;
  title: string;
  price: number;
}

/**
 * Payment handler function type
 */
type PaymentHandler = (response: RazorpayResponse) => Promise<void>;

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
 * This component handles the entire payment flow:
 * 1. Loads the Razorpay script
 * 2. Initiates payment with the backend
 * 3. Opens the Razorpay payment modal
 * 4. Verifies the payment after completion
 * 5. Handles success/failure scenarios
 */
export const PaymentButton = ({
  courseId,
  courseSlug,
  size = 'lg',
  className = '',
  children = 'Enroll Now',
}: PaymentButtonProps): JSX.Element => {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isRazorpayLoaded, setIsRazorpayLoaded] = useState<boolean>(false);
  const router = useRouter();
  const { data: session } = useSession();
  const { requireAuth } = useAuthModalContext();

  // Check if Razorpay is already available in the window object
  useEffect(() => {
    if (typeof window !== 'undefined' && window.Razorpay) {
      setIsRazorpayLoaded(true);
    }
  }, []);

  // Handle successful script load
  const handleScriptLoad = useCallback((): void => {
    setIsRazorpayLoaded(true);
  }, []);

  /**
   * Show error toast with appropriate message
   */
  const showErrorToast = useCallback(
    (error: unknown, message: string): void => {
      // Log error for debugging
      if (process.env.NODE_ENV !== 'production') {
        // biome-ignore lint/suspicious/noConsole: Error logging for debugging
        console.error(message, error);
      }

      // Show error message
      toast.error(
        `${message}: ${error instanceof Error ? error.message : 'Unknown error'}`,
        {
          duration: 5000,
        }
      );
    },
    []
  );

  /**
   * Check if Razorpay is loaded and ready
   */
  const checkRazorpayReady = useCallback((): boolean => {
    if (
      !isRazorpayLoaded &&
      typeof window !== 'undefined' &&
      !window.Razorpay
    ) {
      toast.warning(
        'Payment gateway is loading. Please wait a moment and try again.',
        {
          duration: 3000,
        }
      );
      return false;
    }
    return true;
  }, [isRazorpayLoaded]);

  /**
   * Configure and open Razorpay payment modal
   */
  const openRazorpayModal = useCallback(
    (
      razorpay: RazorpayData,
      course: CourseData,
      handler: PaymentHandler
    ): void => {
      // Configure Razorpay options
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: razorpay.amount,
        currency: razorpay.currency,
        name: 'Learnify',
        description: `Enrollment for ${course.title}`,
        order_id: razorpay.orderId,
        handler,
        prefill: {
          name: session?.user?.name || '',
          email: session?.user?.email || '',
          contact: '',
        },
        theme: {
          color: '#6e2fdc',
        },
        modal: {
          ondismiss: () => {
            setIsLoading(false);
          },
        },
      };

      // Create new Razorpay instance and open payment modal
      // biome-ignore lint/suspicious/noExplicitAny: Razorpay doesn't have official TypeScript definitions
      const razorpayInstance = new (window.Razorpay as any)(options);
      razorpayInstance.open();
    },
    [session?.user]
  );

  /**
   * Handle payment verification after user completes payment
   */
  const handlePaymentVerification = useCallback(
    async (response: RazorpayResponse): Promise<void> => {
      try {
        // Verify payment with backend
        const verificationResponse = await verifyPayment({
          razorpayOrderId: response.razorpay_order_id,
          razorpayPaymentId: response.razorpay_payment_id,
          razorpaySignature: response.razorpay_signature,
        });

        if (!verificationResponse.success) {
          throw new Error(
            verificationResponse.error || 'Payment verification failed'
          );
        }

        // Show success message
        toast.success(
          'Payment successful! You have been enrolled in the course.',
          {
            duration: 5000,
          }
        );

        // Redirect to course page
        router.push(`/course/${courseSlug}`);
        router.refresh();
      } catch (error) {
        showErrorToast(error, 'Payment verification failed');
      }
    },
    [courseSlug, router, showErrorToast]
  );

  /**
   * Initiate payment with the backend
   */
  const initiatePaymentProcess = useCallback(async (): Promise<void> => {
    setIsLoading(true);

    try {
      // Initiate payment with backend
      const response = await initiatePayment(courseId);

      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to initiate payment');
      }

      const { razorpay, course } = response.data;
      openRazorpayModal(razorpay, course, handlePaymentVerification);
    } catch (error) {
      showErrorToast(error, 'Payment failed');
      setIsLoading(false);
    }
  }, [courseId, handlePaymentVerification, openRazorpayModal, showErrorToast]);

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
    await initiatePaymentProcess();
  }, [courseSlug, requireAuth, checkRazorpayReady, initiatePaymentProcess]);

  return (
    <>
      <Script
        id="razorpay-checkout-script"
        src="https://checkout.razorpay.com/v1/checkout.js"
        onLoad={handleScriptLoad}
      />
      <GradientButton
        onClick={handlePayment}
        disabled={isLoading}
        size={size}
        className={className}
        aria-label={
          isLoading ? 'Processing payment...' : 'Enroll in this course'
        }
      >
        {isLoading ? (
          <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          children
        )}
      </GradientButton>
    </>
  );
};

export default PaymentButton;
