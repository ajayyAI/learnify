import type { EnrollmentStatus } from './enrollment';

export enum PaymentStatus {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
  PARTIALLY_REFUNDED = 'PARTIALLY_REFUNDED',
  DISPUTED = 'DISPUTED',
  CANCELLED = 'CANCELLED',
}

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
 * Payment verification request interface
 */
export interface PaymentVerificationRequest extends Record<string, unknown> {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}

/**
 * Refund request interface
 */
export interface RefundRequest extends Record<string, unknown> {
  amount?: number;
  reason: string;
  instant?: boolean;
}

/**
 * Payment verification response interface
 */
export interface PaymentVerificationResponse {
  id: string;
  status: PaymentStatus;
  providerPaymentId: string;
  clientVerified: boolean;
  webhookProcessed: boolean;
}

/**
 * Refund response interface
 */
export interface RefundResponse {
  id: string;
  status: PaymentStatus;
}
