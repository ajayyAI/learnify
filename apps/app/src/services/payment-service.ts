import { apiClient } from '@/lib/api/api-client';
import type { ApiClientResponse } from '@/lib/api/types';
import type { EnrollmentStatus, PaymentStatus } from '@learnify/types';

export const PAYMENT_BASE_PATH = '/api/v1/payments';

/**
 * Payment metadata keys
 */
export enum PaymentMetadataKey {
  CLIENT_VERIFIED = 'clientVerified',
  WEBHOOK_PROCESSED = 'webhookProcessed',
}

/**
 * Base payment response interface
 */
export interface PaymentResponse {
  id: string;
  userId: string;
  courseId?: string;
  amount: string;
  currency: string;
  provider: string;
  providerPaymentId?: string;
  status: PaymentStatus;
  paymentType: string;
  metadata?: Record<string, unknown>;
  receiptUrl?: string;
  refundedAmount?: string;
  refundReason?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  refundedAt?: string;
}

/**
 * Type alias for immutability
 */
export type ReadonlyPayment = Readonly<PaymentResponse>;

/**
 * Payment status response interface
 */
export interface PaymentStatusResponse {
  id: string;
  userId: string;
  status: PaymentStatus;
  providerStatus?: string;
  clientVerified: boolean;
  webhookProcessed: boolean;
  enrollmentStatus?: EnrollmentStatus;
  amount: string;
  currency: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  courseId?: string;
  providerPaymentId?: string;
}

/**
 * Payment initialization response type
 */
export interface PaymentInitResponse {
  paymentId: string;
  enrollmentId: string;
  razorpay: {
    orderId: string;
    amount: number;
    currency: string;
  };
  course: {
    id: string;
    title: string;
    price: number;
  };
}

/**
 * Payment verification request interface
 * Includes index signature to make it compatible with Record<string, unknown>
 */
export interface PaymentVerificationRequest {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  [key: string]: unknown;
}

/**
 * Refund request interface
 * Includes index signature to make it compatible with Record<string, unknown>
 */
export interface RefundRequest {
  amount?: number;
  reason: string;
  instant?: boolean;
  [key: string]: unknown;
}

/**
 * Payment service for handling all payment-related API calls
 */
export const paymentService = {
  /**
   * Initiates a payment for a course
   * @param courseId - Course ID to purchase
   * @returns Payment initialization data with Razorpay order details
   */
  initiatePayment: async (
    courseId: string
  ): Promise<ApiClientResponse<PaymentInitResponse>> => {
    return await apiClient<PaymentInitResponse>(PAYMENT_BASE_PATH, {
      method: 'POST',
      body: { courseId },
    });
  },

  /**
   * Verifies a payment after Razorpay callback
   * @param verificationData - Payment verification data from Razorpay
   * @returns Verified payment details
   */
  verifyPayment: async (
    verificationData: PaymentVerificationRequest
  ): Promise<ApiClientResponse<ReadonlyPayment>> => {
    return await apiClient<ReadonlyPayment>(`${PAYMENT_BASE_PATH}/verify`, {
      method: 'POST',
      body: verificationData,
    });
  },

  /**
   * Gets payment details by ID
   * @param id - Payment ID
   * @returns Payment details
   */
  getPaymentById: async (
    id: string
  ): Promise<ApiClientResponse<ReadonlyPayment>> => {
    return await apiClient<ReadonlyPayment>(`${PAYMENT_BASE_PATH}/${id}`);
  },

  /**
   * Gets payment status with webhook processing information
   * @param id - Payment ID
   * @returns Payment status with webhook and enrollment information
   */
  getPaymentStatus: async (
    id: string
  ): Promise<ApiClientResponse<PaymentStatusResponse>> => {
    return await apiClient<PaymentStatusResponse>(
      `${PAYMENT_BASE_PATH}/${id}/status`
    );
  },

  /**
   * Gets all payments for the current user
   * @param params - Query parameters for filtering and pagination
   * @returns Paginated list of payments
   */
  getUserPayments: async (params?: {
    page?: number;
    limit?: number;
    status?: PaymentStatus;
  }): Promise<
    ApiClientResponse<{
      items: ReadonlyPayment[];
      pagination: {
        totalItems: number;
        itemCount: number;
        itemsPerPage: number;
        totalPages: number;
        currentPage: number;
      };
    }>
  > => {
    return await apiClient(`${PAYMENT_BASE_PATH}`, {
      params,
    });
  },

  /**
   * Initiates a refund for a payment
   * @param paymentId - Payment ID to refund
   * @param refundData - Refund details including reason, optional amount, and instant flag
   * @returns Refund details
   */
  initiateRefund: async (
    paymentId: string,
    refundData: RefundRequest
  ): Promise<ApiClientResponse<ReadonlyPayment>> => {
    return await apiClient<ReadonlyPayment>(
      `${PAYMENT_BASE_PATH}/${paymentId}/refund`,
      {
        method: 'POST',
        body: refundData,
      }
    );
  },
};

// Export individual functions for backward compatibility
export const {
  initiatePayment,
  verifyPayment,
  getPaymentById,
  getPaymentStatus,
  getUserPayments,
  initiateRefund,
} = paymentService;
