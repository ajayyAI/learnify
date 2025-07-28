'use client';

import { toast } from '@/components/ui/sonner';
import { ENROLLMENT_STATUS_KEYS } from '@/constants/queries';
import { PUBLIC } from '@/lib/env/client';
import {
  enrollInCourse,
  getPaymentStatus,
  verifyPayment as verifyPaymentApi,
} from '@/services/enrollment-service';
import {
  EnrollmentStatus,
  type FreeEnrollmentResponse,
  type PaidEnrollmentResponse,
  PaymentStatus,
  type PaymentStatusResponse,
  type PaymentVerificationRequest,
} from '@/types';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Simple logger utility to avoid direct console usage
 * Only logs in non-production environments
 */
const logger = {
  error: (message: string, error?: unknown): void => {
    if (process.env.NODE_ENV !== 'production') {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.error(message, error);
    }
  },
  warn: (message: string, error?: unknown): void => {
    if (process.env.NODE_ENV !== 'production') {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.warn(message, error);
    }
  },
};

/**
 * Configuration options for the payment hook
 */
interface PaymentConfig {
  /** Maximum number of polling attempts */
  maxPollingAttempts: number;
  /** Initial polling interval in milliseconds */
  initialPollingInterval: number;
  /** Maximum polling interval in milliseconds */
  maxPollingInterval: number;
  /** Backoff factor for exponential backoff */
  backoffFactor: number;
  /** Maximum consecutive errors before stopping polling */
  maxConsecutiveErrors: number;
}

/**
 * Payment hook state
 */
interface PaymentState {
  /** Whether payment is being initiated */
  isInitiating: boolean;
  /** Whether payment is being verified */
  isVerifying: boolean;
  /** Whether payment status is being polled */
  isPolling: boolean;
  /** Whether any payment operation is in progress */
  isLoading: boolean;
  /** Current payment ID being processed */
  currentPaymentId: string | null;
  /** Current payment status */
  paymentStatus: PaymentStatusResponse | null;
}

/**
 * Default configuration for payment polling
 */
const DEFAULT_CONFIG: PaymentConfig = {
  maxPollingAttempts: 15,
  initialPollingInterval: 2000,
  maxPollingInterval: 10000,
  backoffFactor: 1.5,
  maxConsecutiveErrors: 3,
};

interface UsePaymentProps {
  courseId: string;
  courseSlug: string;
}

/**
 * Hook for handling payment operations
 * @param courseId - Course ID for cache invalidation
 * @param courseSlug - Course slug for redirection after payment
 * @param config - Optional configuration for polling behavior
 */
export const usePayment = (
  { courseId, courseSlug }: UsePaymentProps,
  config: Partial<PaymentConfig> = {}
) => {
  const queryClient = useQueryClient();

  // Merge default config with user-provided config
  const paymentConfig = { ...DEFAULT_CONFIG, ...config };

  // Payment state
  const [state, setState] = useState<PaymentState>({
    isInitiating: false,
    isVerifying: false,
    isPolling: false,
    isLoading: false,
    currentPaymentId: null,
    paymentStatus: null,
  });

  // Refs for polling control
  const pollingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const attemptCountRef = useRef<number>(0);
  const consecutiveErrorsRef = useRef<number>(0);

  /**
   * Clean up polling resources
   */
  const cleanupPolling = useCallback(() => {
    if (pollingTimeoutRef.current) {
      clearTimeout(pollingTimeoutRef.current);
      pollingTimeoutRef.current = null;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    attemptCountRef.current = 0;
    consecutiveErrorsRef.current = 0;
  }, []);

  /**
   * Reset all payment state
   */
  const resetState = useCallback(() => {
    cleanupPolling();
    setState({
      isInitiating: false,
      isVerifying: false,
      isPolling: false,
      isLoading: false,
      currentPaymentId: null,
      paymentStatus: null,
    });
  }, [cleanupPolling]);

  /**
   * Update specific payment state properties
   */
  const updateState = useCallback((updates: Partial<PaymentState>) => {
    setState((prev) => ({ ...prev, ...updates }));
  }, []);

  /**
   * Show error toast with consistent formatting
   */
  const showErrorToast = useCallback(
    (error: unknown, message: string): void => {
      // Log error for debugging
      logger.error(message, error);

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
   * Check if Razorpay is ready to use (only needed for paid courses)
   */
  const checkRazorpayReady = useCallback((): boolean => {
    // For free courses, we don't need Razorpay, so always return true
    // The actual Razorpay check will happen in the enrollment flow if needed
    return true;
  }, []);

  /**
   * Check if payment is complete based on status
   */
  const isPaymentComplete = useCallback(
    (status: PaymentStatusResponse): boolean => {
      return (
        (status.status === PaymentStatus.COMPLETED ||
          status.providerStatus === 'captured') &&
        status.webhookProcessed &&
        status.enrollmentStatus === EnrollmentStatus.ACTIVE
      );
    },
    []
  );

  /**
   * Handle successful payment completion
   */
  const handlePaymentSuccess = useCallback(() => {
    cleanupPolling();
    updateState({
      isPolling: false,
      isVerifying: false,
      isLoading: false,
    });

    toast.success('Payment confirmed!', {
      description: 'You have been enrolled in the course.',
      duration: 5000,
    });

    // Force refetch all enrollment status queries to ensure UI is updated
    queryClient.invalidateQueries({
      queryKey: ENROLLMENT_STATUS_KEYS.all,
      // Force refetch to ensure we get fresh data
      refetchType: 'all',
    });

    // Also update the specific course enrollment status
    if (courseId) {
      queryClient.setQueryData(ENROLLMENT_STATUS_KEYS.detail(courseId), {
        accessStatus: 'ENROLLED',
      });
    }

    // Get course data for celebration modal
    const courseData = queryClient.getQueryData<{ title: string }>([
      'courses',
      'slug',
      courseSlug,
    ]);

    // Dispatch event to show celebration modal
    // Using a custom event allows us to communicate with the provider
    // without direct import dependencies
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('payment:success', {
          detail: {
            courseTitle: courseData?.title || 'this course',
            courseSlug,
          },
        })
      );
    }
  }, [cleanupPolling, courseId, courseSlug, queryClient, updateState]);

  /**
   * Handle payment failure
   */
  const handlePaymentFailure = useCallback(() => {
    cleanupPolling();
    updateState({
      isPolling: false,
      isVerifying: false,
      isLoading: false,
    });

    toast.error('Payment failed', {
      description: 'Your payment was declined or failed to process.',
      duration: 5000,
    });
  }, [cleanupPolling, updateState]);

  /**
   * Handle pending payment state
   */
  const handlePendingPayment = useCallback(
    (status: PaymentStatusResponse) => {
      cleanupPolling();
      updateState({
        isPolling: false,
        isVerifying: false,
        isLoading: false,
      });

      const message =
        status.clientVerified && !status.webhookProcessed
          ? 'Your payment is being processed. You will be enrolled shortly.'
          : 'Payment status is being confirmed. Please check back in a few minutes.';

      toast.info('Payment processing', {
        description: message,
        duration: 8000,
      });
    },
    [cleanupPolling, updateState]
  );

  /**
   * Verify payment with backend after Razorpay callback
   */
  const verifyPayment = useCallback(
    async (data: PaymentVerificationRequest): Promise<string | null> => {
      updateState({ isVerifying: true });

      try {
        const response = await verifyPaymentApi(data);
        if (!response.success || !response.data) {
          throw new Error('Payment verification failed');
        }
        return response.data.id;
      } catch (error) {
        showErrorToast(error, 'Payment verification failed');
        updateState({ isVerifying: false, isLoading: false });
        return null;
      }
    },
    [showErrorToast, updateState]
  );

  /**
   * Fetch current payment status from API
   */
  const fetchPaymentStatus = useCallback(
    async (paymentId: string): Promise<PaymentStatusResponse | null> => {
      // Create new abort controller for this request
      abortControllerRef.current = new AbortController();

      try {
        const response = await getPaymentStatus(paymentId);

        if (!response.success || !response.data) {
          throw new Error('Failed to fetch payment status');
        }

        // Reset error counter on successful fetch
        consecutiveErrorsRef.current = 0;

        return response.data;
      } catch (error) {
        // Ignore aborted requests
        if (error instanceof Error && error.name === 'AbortError') {
          return null;
        }

        // Increment consecutive error counter
        consecutiveErrorsRef.current++;

        // Only show error toast if we've hit the threshold
        if (
          consecutiveErrorsRef.current >= paymentConfig.maxConsecutiveErrors
        ) {
          showErrorToast(error, 'Failed to check payment status');
        } else {
          logger.warn('Payment status check failed, retrying...', error);
        }

        return null;
      }
    },
    [paymentConfig.maxConsecutiveErrors, showErrorToast]
  );

  /**
   * Poll for payment status updates
   * This is necessary because payment completion happens asynchronously via webhooks
   */
  const pollPaymentStatus = useCallback(
    async (paymentId: string): Promise<void> => {
      if (!paymentId) return;

      // Update state to indicate polling has started
      updateState({
        isPolling: true,
        currentPaymentId: paymentId,
      });

      // Reset attempt counter
      attemptCountRef.current = 0;

      // Check initial status before starting polling
      try {
        const initialStatus = await fetchPaymentStatus(paymentId);

        // If payment is already complete, handle success and exit
        if (initialStatus && isPaymentComplete(initialStatus)) {
          handlePaymentSuccess();
          return;
        }

        // Store the initial status
        updateState({ paymentStatus: initialStatus });

        // Start polling if payment is not complete
        pollNextAttempt(paymentId);
      } catch (error) {
        showErrorToast(error, 'Error checking payment status');
        updateState({
          isPolling: false,
          isVerifying: false,
          isLoading: false,
        });
      }
    },
    [
      fetchPaymentStatus,
      handlePaymentSuccess,
      isPaymentComplete,
      showErrorToast,
      updateState,
    ]
  );

  /**
   * Schedule the next polling attempt with exponential backoff
   */
  const pollNextAttempt = useCallback(
    async (paymentId: string) => {
      // Check if we've reached max attempts
      if (attemptCountRef.current >= paymentConfig.maxPollingAttempts) {
        const finalStatus = await fetchPaymentStatus(paymentId);

        if (finalStatus) {
          handlePendingPayment(finalStatus);
        } else {
          updateState({
            isPolling: false,
            isVerifying: false,
            isLoading: false,
          });
        }
        return;
      }

      // Increment attempt counter
      attemptCountRef.current++;

      // Calculate delay with exponential backoff and jitter
      const baseDelay = Math.min(
        paymentConfig.initialPollingInterval *
          paymentConfig.backoffFactor ** (attemptCountRef.current - 1),
        paymentConfig.maxPollingInterval
      );
      const jitter = baseDelay * 0.2 * (Math.random() * 2 - 1);
      const delay = Math.floor(baseDelay + jitter);

      // Schedule next poll
      pollingTimeoutRef.current = setTimeout(async () => {
        // Fetch current status
        const status = await fetchPaymentStatus(paymentId);

        // Update state with latest status
        if (status) {
          updateState({ paymentStatus: status });
        }

        // Process the status
        if (!status) {
          // Too many consecutive errors, stop polling
          if (
            consecutiveErrorsRef.current >= paymentConfig.maxConsecutiveErrors
          ) {
            updateState({
              isPolling: false,
              isVerifying: false,
              isLoading: false,
            });
            return;
          }

          // Continue polling on error
          pollNextAttempt(paymentId);
        } else if (isPaymentComplete(status)) {
          // Payment complete, handle success
          handlePaymentSuccess();
        } else if (status.status === PaymentStatus.FAILED) {
          // Payment failed
          handlePaymentFailure();
        } else {
          // Payment still pending, continue polling
          pollNextAttempt(paymentId);
        }
      }, delay);
    },
    [
      fetchPaymentStatus,
      handlePaymentFailure,
      handlePaymentSuccess,
      handlePendingPayment,
      isPaymentComplete,
      paymentConfig.backoffFactor,
      paymentConfig.initialPollingInterval,
      paymentConfig.maxConsecutiveErrors,
      paymentConfig.maxPollingAttempts,
      paymentConfig.maxPollingInterval,
      updateState,
    ]
  );

  /**
   * Handle successful free course enrollment
   */
  const handleFreeEnrollmentSuccess = useCallback(
    (enrollmentData: FreeEnrollmentResponse) => {
      updateState({
        isInitiating: false,
        isLoading: false,
      });

      toast.success('Enrolled successfully!', {
        description: `You have been enrolled in ${enrollmentData.course.title}.`,
        duration: 5000,
      });

      // Update enrollment status in cache
      queryClient.invalidateQueries({
        queryKey: ENROLLMENT_STATUS_KEYS.all,
        refetchType: 'all',
      });

      if (enrollmentData.course.id) {
        queryClient.setQueryData(
          ENROLLMENT_STATUS_KEYS.detail(enrollmentData.course.id),
          {
            accessStatus: 'ENROLLED',
          }
        );
      }

      // Dispatch success event for free enrollment
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('payment:success', {
            detail: {
              courseTitle: enrollmentData.course.title,
              courseSlug: enrollmentData.course.slug,
            },
          })
        );
      }
    },
    [queryClient, updateState]
  );

  /**
   * Handle paid course enrollment with Razorpay
   */
  const handlePaidEnrollment = useCallback(
    async (enrollmentData: PaidEnrollmentResponse) => {
      const { razorpay } = enrollmentData;

      // Verify Razorpay is loaded
      if (!window.Razorpay) {
        throw new Error('Payment gateway not loaded');
      }

      // Create Razorpay options
      const razorpayOptions = {
        key: PUBLIC.RAZORPAY_KEY,
        amount: razorpay.amount,
        currency: razorpay.currency,
        name: 'learnify.io',
        description: 'Course Enrollment',
        order_id: razorpay.orderId,
        handler: async (response: {
          razorpay_payment_id: string;
          razorpay_order_id: string;
          razorpay_signature: string;
        }) => {
          // Verify payment with backend
          const verifiedPaymentId = await verifyPayment({
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });

          updateState({ isInitiating: false });

          // Poll for webhook confirmation if verification succeeded
          if (verifiedPaymentId) {
            await pollPaymentStatus(verifiedPaymentId);
          } else {
            updateState({ isLoading: false });
          }
        },
        prefill: {
          name: '',
          email: '',
          contact: '',
        },
        theme: {
          color: '#3182CE',
        },
        modal: {
          ondismiss: () => {
            updateState({
              isInitiating: false,
              isLoading: false,
            });
          },
        },
      };

      // Create and open Razorpay instance
      const razorpayInstance = new window.Razorpay(razorpayOptions);
      razorpayInstance.open();

      // Handle payment cancellation
      razorpayInstance.on('payment.cancel', () => {
        updateState({
          isInitiating: false,
          isLoading: false,
        });
      });
    },
    [pollPaymentStatus, updateState, verifyPayment]
  );

  /**
   * Initiate enrollment process (handles both free and paid courses)
   */
  const initiatePayment = useCallback(
    async (courseId: string): Promise<void> => {
      updateState({
        isInitiating: true,
        isLoading: true,
      });

      try {
        // Step 1: Enroll in course (handles both free and paid)
        const enrollmentResponse = await enrollInCourse(courseId);

        if (!enrollmentResponse.success || !enrollmentResponse.data) {
          throw new Error(
            enrollmentResponse.error || 'Failed to enroll in course'
          );
        }

        const enrollmentData = enrollmentResponse.data;

        // Handle free course enrollment
        if (enrollmentData.type === 'free_enrollment') {
          handleFreeEnrollmentSuccess(enrollmentData);
          return;
        }

        // Handle paid course enrollment
        if (enrollmentData.type === 'paid_enrollment') {
          await handlePaidEnrollment(enrollmentData);
          return;
        }

        throw new Error('Unknown enrollment type');
      } catch (error) {
        updateState({
          isInitiating: false,
          isLoading: false,
        });
        showErrorToast(error, 'Failed to enroll in course');
      }
    },
    [
      handleFreeEnrollmentSuccess,
      handlePaidEnrollment,
      showErrorToast,
      updateState,
    ]
  );

  // Clean up polling on unmount
  useEffect(() => {
    return () => {
      cleanupPolling();
    };
  }, [cleanupPolling]);

  return {
    // State
    isInitiating: state.isInitiating,
    isVerifying: state.isVerifying,
    isPolling: state.isPolling,
    isLoading: state.isLoading,
    paymentStatus: state.paymentStatus,

    // Actions
    initiatePayment,
    checkRazorpayReady,
    cancelPayment: resetState,
  };
};

export default usePayment;
