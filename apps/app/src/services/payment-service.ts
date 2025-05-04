import { apiClient } from '@/lib/api/api-client';
import type { ApiClientResponse } from '@/lib/api/types';

export const PAYMENT_BASE_PATH = '/api/v1/payments';

// Payment interfaces based on the Prisma schema
export interface PaymentResponse {
  id: string;
  userId: string;
  courseId?: string;
  amount: number;
  currency: string;
  provider: string;
  providerPaymentId?: string;
  status: string;
  paymentType: string;
  metadata?: Record<string, unknown>;
  receiptUrl?: string;
  refundedAmount?: number;
  refundReason?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  refundedAt?: string;
}

// Type alias for immutability
type ReadonlyPayment = Readonly<PaymentResponse>;

// Payment initialization response type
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
 * Initiates a payment for a course
 * @param courseId - Course ID to purchase
 * @returns Payment initialization data with Razorpay order details
 */
export const initiatePayment = async (
  courseId: string
): Promise<ApiClientResponse<PaymentInitResponse>> => {
  return await apiClient<PaymentInitResponse>(PAYMENT_BASE_PATH, {
    method: 'POST',
    body: { courseId },
  });
};

/**
 * Verifies a payment after Razorpay callback
 * @param verificationData - Payment verification data from Razorpay
 * @returns Verified payment details
 */
export const verifyPayment = async (verificationData: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): Promise<ApiClientResponse<ReadonlyPayment>> => {
  return await apiClient<ReadonlyPayment>(`${PAYMENT_BASE_PATH}/verify`, {
    method: 'POST',
    body: verificationData,
  });
};

/**
 * Gets payment details by ID
 * @param id - Payment ID
 * @returns Payment details
 */
export const getPaymentById = async (
  id: string
): Promise<ApiClientResponse<ReadonlyPayment>> => {
  return await apiClient<ReadonlyPayment>(`${PAYMENT_BASE_PATH}/${id}`);
};

/**
 * Gets payment status with webhook processing information
 * @param id - Payment ID
 * @returns Payment status with webhook and enrollment information
 */
export const getPaymentStatus = async (
  id: string
): Promise<
  ApiClientResponse<{
    id: string;
    status: string;
    providerStatus?: string;
    clientVerified: boolean;
    webhookProcessed: boolean;
    enrollmentStatus?: string;
    userId: string;
  }>
> => {
  const response = await apiClient<{
    id: string;
    status: string;
    providerStatus?: string;
    metadata?: Record<string, unknown>;
    userId: string;
    enrollment?: {
      status: string;
    };
  }>(`${PAYMENT_BASE_PATH}/${id}/status`);

  if (!response.data) {
    throw new Error('Payment status not found');
  }

  return {
    ...response,
    data: {
      id: response.data.id,
      status: response.data.status,
      providerStatus: response.data.providerStatus,
      clientVerified: response.data.metadata?.clientVerified === true,
      webhookProcessed: response.data.metadata?.webhookProcessed === true,
      enrollmentStatus: response.data.enrollment?.status,
      userId: response.data.userId,
    },
  };
};

/**
 * Gets all payments for the current user
 * @param params - Query parameters for filtering and pagination
 * @returns Paginated list of payments
 */
export const getUserPayments = async (params?: {
  page?: number;
  limit?: number;
  status?: string;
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
};
