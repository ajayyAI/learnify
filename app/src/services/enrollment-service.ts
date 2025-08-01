import { apiClient } from '@/lib/api/api-client';
import type { ApiClientResponse, PaginationMeta } from '@/lib/api/types';
import type {
  EnrolledCourseWithDetails,
  EnrollmentQueryParams,
  EnrollmentRequest,
  EnrollmentResponse,
  PaymentStatusResponse,
  PaymentVerificationRequest,
  PaymentVerificationResponse,
} from '@/types';
import {
  ENROLLMENT_ADMIN_BASE_PATH,
  ENROLLMENT_BASE_PATH,
  PAYMENT_BASE_PATH,
} from './constants';

/**
 * Enroll in a course - handles both free and paid courses
 * @param courseId - Course ID to enroll in
 * @param enrollmentData - Optional enrollment data
 * @returns Enrollment response (free or paid)
 */
export const enrollInCourse = async (
  courseId: string,
  enrollmentData: EnrollmentRequest = {}
): Promise<ApiClientResponse<EnrollmentResponse>> => {
  return await apiClient<EnrollmentResponse>(
    `${ENROLLMENT_BASE_PATH}/${courseId}/enroll`,
    {
      method: 'POST',
      body: enrollmentData,
    }
  );
};

/**
 * Verify a payment after Razorpay callback (for paid courses)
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
 * Get payment status for polling (for paid courses)
 * @param paymentId - Payment ID
 * @returns Payment status with enrollment information
 */
export const getPaymentStatus = async (
  paymentId: string
): Promise<ApiClientResponse<PaymentStatusResponse>> => {
  return await apiClient<PaymentStatusResponse>(
    `${PAYMENT_BASE_PATH}/${paymentId}/status`
  );
};

/**
 * Get current user's enrollments with course details
 * @param params - Query parameters for filtering and pagination
 * @param options - Request options (e.g., cookie for SSR)
 * @returns User's enrollments with course details
 */
export const getMyEnrollments = async (
  params?: EnrollmentQueryParams,
  options?: { cookie?: string }
): Promise<
  ApiClientResponse<{
    items: EnrolledCourseWithDetails[];
    pagination: PaginationMeta;
  }>
> => {
  return await apiClient(`${ENROLLMENT_BASE_PATH}/my-enrollments`, {
    params,
    headers: options?.cookie ? { cookie: options.cookie } : undefined,
  });
};

/**
 * Get all enrollments (admin only)
 * @param params - Query parameters for filtering and pagination
 * @param headers - Optional headers for authentication
 * @returns All enrollments with course details
 */
export const getAllEnrollments = async (
  params?: EnrollmentQueryParams,
  headers?: HeadersInit
): Promise<
  ApiClientResponse<{
    items: EnrolledCourseWithDetails[];
    pagination: PaginationMeta;
  }>
> => {
  return await apiClient(`${ENROLLMENT_ADMIN_BASE_PATH}`, {
    params,
    headers,
  });
};
