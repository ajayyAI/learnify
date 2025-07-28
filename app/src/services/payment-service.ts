import { apiClient } from '@/lib/api/api-client';
import type { ApiClientResponse } from '@/lib/api/types';
import type {
  PaymentStatusResponse,
  PaymentVerificationRequest,
  PaymentVerificationResponse,
  RefundRequest,
  RefundResponse,
} from '@/types';
import { PAYMENT_ADMIN_BASE_PATH, PAYMENT_BASE_PATH } from './constants';

/**
 * Verify a payment after Razorpay callback
 * @param verificationData - Payment verification data from Razorpay
 * @returns Verified payment details
 */
export const verifyPayment = async (
  verificationData: PaymentVerificationRequest
): Promise<ApiClientResponse<PaymentVerificationResponse>> => {
  return await apiClient<PaymentVerificationResponse>(
    `${PAYMENT_BASE_PATH}/verify`,
    {
      method: 'POST',
      body: verificationData,
    }
  );
};

/**
 * Get payment status with webhook processing information
 * @param id - Payment ID
 * @returns Payment status with webhook and enrollment information
 */
export const getPaymentStatus = async (
  id: string
): Promise<ApiClientResponse<PaymentStatusResponse>> => {
  return await apiClient<PaymentStatusResponse>(
    `${PAYMENT_BASE_PATH}/${id}/status`
  );
};

/**
 * Initiate a refund for a payment
 * @param paymentId - Payment ID to refund
 * @param refundData - Refund details including reason, optional amount, and instant flag
 * @returns Refund details
 */
export const initiateRefund = async (
  paymentId: string,
  refundData: RefundRequest
): Promise<ApiClientResponse<RefundResponse>> => {
  return await apiClient<RefundResponse>(
    `${PAYMENT_ADMIN_BASE_PATH}/refund/${paymentId}`,
    {
      method: 'POST',
      body: refundData,
    }
  );
};
