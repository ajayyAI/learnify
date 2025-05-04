'use client';

import { useSession } from '@/lib/auth-client';
import {
  getPaymentStatus,
  initiatePayment,
  verifyPayment,
} from '@/services/payment-service';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

/**
 * Razorpay response interface
 */
interface RazorpayResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

/**
 * Payment hook for handling Razorpay integration with webhook-based verification
 */
export const usePayment = (courseSlug: string) => {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [isPolling, setIsPolling] = useState<boolean>(false);
  const [isRazorpayLoaded, setIsRazorpayLoaded] = useState<boolean>(false);
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const router = useRouter();
  const { data: session } = useSession();

  // Check if Razorpay is already available in the window object
  useEffect(() => {
    if (typeof window !== 'undefined' && window.Razorpay) {
      setIsRazorpayLoaded(true);
    }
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
      toast.warning('Payment gateway is loading.', {
        description: 'Please wait a moment and try again.',
        duration: 3000,
      });
      return false;
    }
    return true;
  }, [isRazorpayLoaded]);

  /**
   * Poll for payment status updates
   * This is necessary because payment completion happens asynchronously via webhooks
   */
  const pollPaymentStatus = useCallback(
    async (id: string, maxAttempts = 10): Promise<void> => {
      if (!id) return;

      setIsPolling(true);
      let attempts = 0;
      let isEnrolled = false;

      // Define payment status type for better type safety
      type PaymentStatus = {
        id: string;
        status: string;
        providerStatus?: string;
        clientVerified: boolean;
        webhookProcessed: boolean;
        enrollmentStatus?: string;
        userId: string;
      };

      // Check if payment is complete and enrollment is active
      const checkPaymentComplete = (status: PaymentStatus): boolean =>
        (status.status === 'COMPLETED' ||
          status.providerStatus === 'captured') &&
        status.webhookProcessed &&
        status.enrollmentStatus === 'ACTIVE';

      // Handle successful payment completion
      const handleSuccess = (): void => {
        setIsPolling(false);
        setIsVerifying(false);
        isEnrolled = true;

        toast.success('Payment confirmed!', {
          description: 'You have been enrolled in the course.',
          duration: 5000,
        });

        router.push(`/course/${courseSlug}`);
        router.refresh();
      };

      // Handle payment failure
      const handleFailure = (): void => {
        setIsPolling(false);
        setIsVerifying(false);
        throw new Error('Payment failed or was declined');
      };

      // Handle pending payment status after max attempts
      const handlePending = (status: PaymentStatus): void => {
        setIsPolling(false);

        if (status.clientVerified && !status.webhookProcessed) {
          toast.info('Your payment is being processed.', {
            description: 'You will be enrolled shortly.',
            duration: 8000,
          });
        } else {
          toast.info('Payment status is being confirmed.', {
            description: 'Please check back in a few minutes.',
            duration: 8000,
          });
        }

        setIsVerifying(false);
      };

      // Fetch current payment status from API
      const fetchPaymentStatus = async (): Promise<PaymentStatus | null> => {
        try {
          const response = await getPaymentStatus(id);

          if (!response || !response.data) {
            throw new Error('Failed to fetch payment status');
          }

          return response.data;
        } catch (error) {
          showErrorToast(error, 'Failed to check payment status');
          return null;
        }
      };

      // Process a single poll attempt
      const processPollAttempt = async (): Promise<boolean> => {
        const status = await fetchPaymentStatus();

        if (!status) {
          setIsPolling(false);
          setIsVerifying(false);
          return false;
        }

        // Check for completed payment
        if (checkPaymentComplete(status)) {
          handleSuccess();
          return false;
        }

        // Check for failed payment
        if (status.status === 'FAILED') {
          handleFailure();
          return false;
        }

        // Check if we've reached max attempts
        if (++attempts >= maxAttempts) {
          handlePending(status);
          return false;
        }

        // Continue polling
        return true;
      };

      // Main polling loop
      const poll = async (): Promise<void> => {
        const shouldContinue = await processPollAttempt();

        if (!shouldContinue) {
          return;
        }

        // Wait before next poll
        await new Promise((resolve) => setTimeout(resolve, 2000));

        // Continue polling
        await poll();
      };

      try {
        await poll();
      } finally {
        // If enrolled successfully, we're done
        if (isEnrolled) {
          setIsLoading(false);
        } else {
          // If we got here, polling completed without enrollment confirmation
          setIsLoading(false);
        }
      }
    },
    [courseSlug, router, showErrorToast]
  );

  /**
   * Handle payment verification after user completes payment
   */
  const handlePaymentVerification = useCallback(
    async (response: RazorpayResponse): Promise<void> => {
      setIsVerifying(true);

      try {
        // Show immediate feedback
        toast.loading('Verifying your payment...', {
          id: 'payment-verification',
        });

        // Verify payment with backend
        const verificationResponse = await verifyPayment({
          razorpayOrderId: response.razorpay_order_id,
          razorpayPaymentId: response.razorpay_payment_id,
          razorpaySignature: response.razorpay_signature,
        });

        if (!verificationResponse || !verificationResponse.data) {
          toast.dismiss('payment-verification');
          throw new Error('Payment verification failed');
        }

        // Get the payment ID from the verification response
        const verifiedPaymentId = verificationResponse.data.id;

        // Store payment ID for status polling if not already set
        if (!paymentId && verifiedPaymentId) {
          setPaymentId(verifiedPaymentId);
        }

        // Update toast to show we're waiting for confirmation
        toast.success('Payment received! Confirming enrollment...', {
          id: 'payment-verification',
          duration: 5000,
        });

        // Start polling for payment status updates
        // This is necessary because the actual payment confirmation happens via webhooks
        const idToUse = paymentId || verifiedPaymentId;
        if (idToUse) {
          await pollPaymentStatus(idToUse);
        } else {
          throw new Error('No payment ID available for status polling');
        }
      } catch (error) {
        toast.dismiss('payment-verification');
        showErrorToast(error, 'Payment verification failed');
        setIsVerifying(false);
        setIsLoading(false);
      }
    },
    [paymentId, pollPaymentStatus, showErrorToast]
  );

  /**
   * Configure and open Razorpay payment modal
   */
  const openRazorpayModal = useCallback(
    (
      razorpay: {
        orderId: string;
        amount: number;
        currency: string;
      },
      course: {
        id: string;
        title: string;
        price: number;
      },
      id: string
    ): void => {
      // Store payment ID for status polling
      setPaymentId(id);

      // Configure Razorpay options
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: razorpay.amount,
        currency: razorpay.currency,
        name: 'Learnify',
        description: `Enrollment for ${course.title}`,
        order_id: razorpay.orderId,
        retry: {
          enabled: true,
        },
        handler: handlePaymentVerification,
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
            // Only reset loading if we're not in verification phase
            if (!isVerifying) {
              setIsLoading(false);
            }
          },
        },
      };

      // Create new Razorpay instance and open payment modal
      // biome-ignore lint/suspicious/noExplicitAny: Razorpay doesn't have official TypeScript definitions
      const razorpayInstance = new (window.Razorpay as any)(options);
      razorpayInstance.open();
    },
    [session?.user, isVerifying, handlePaymentVerification]
  );

  /**
   * Initiate payment for a course
   */
  const initiatePaymentProcess = useCallback(
    async (courseId: string): Promise<void> => {
      setIsLoading(true);

      try {
        // Initiate payment with backend
        const response = await initiatePayment(courseId);

        if (!response || !response.data) {
          throw new Error('Failed to initiate payment');
        }

        const { razorpay, course, paymentId } = response.data;

        // Open Razorpay payment modal
        openRazorpayModal(razorpay, course, paymentId);
      } catch (error) {
        showErrorToast(error, 'Payment failed');
        setIsLoading(false);
      }
    },
    [openRazorpayModal, showErrorToast]
  );

  return {
    isLoading,
    isVerifying,
    isPolling,
    isRazorpayLoaded,
    initiatePayment: initiatePaymentProcess,
    checkRazorpayReady,
  };
};

export default usePayment;
