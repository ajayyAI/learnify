import type { CourseLevel, PublishStatus } from './course';
import type { PaymentStatus } from './payment';

export interface EnrolledCourseWithDetails {
  // Enrollment fields
  id: string;
  userId: string;
  courseId: string;
  status: string;
  progressPercentage: number;
  lastLessonId: string | null;
  enrolledAt: Date;
  completedAt: Date | null;
  lastAccessedAt: Date | null;

  // Course fields
  course: {
    id: string;
    title: string;
    subtitle: string | null;
    slug: string;
    status: PublishStatus;
    level: CourseLevel;
    thumbnailUrl: string;
    durationSeconds: number;
    lessonCount: number;
    averageRating: number;
    reviewCount: number;
  };

  user: {
    id: true;
    name: true;
    email: true;
  };

  payment?: {
    id: string;
    status: string;
    amount: number;
  };
}

/**
 * Query parameters for enrollment requests
 * Simplified to include only essential parameters
 */
export interface EnrollmentQueryParams {
  readonly skip?: number;
  readonly take?: number;
  readonly orderByField?:
    | 'enrolledAt'
    | 'lastAccessedAt'
    | 'progressPercentage'
    | 'updatedAt';
  readonly orderByDirection?: 'asc' | 'desc';
  readonly status?: string;
  readonly includeProgress?: boolean;
  readonly [key: string]: string | number | boolean | undefined;
}

/**
 * Represents a user's enrollment in a course
 */
export interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  status: string;
  expiresAt?: string | null;
  progressPercentage: number;
  lastLessonId?: string | null;
  enrolledAt: string;
  updatedAt: string;
  completedAt?: string | null;
  lastAccessedAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
    image?: string | null;
  };
  course?: {
    id: string;
    title: string;
    slug: string;
  };
}

export enum EnrollmentStatus {
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  EXPIRED = 'EXPIRED',
  REFUNDED = 'REFUNDED',
  CANCELED = 'CANCELED',
  PENDING = 'PENDING',
}

/**
 * Enrollment request interface
 */
export interface EnrollmentRequest extends Record<string, unknown> {
  description?: string;
  metadata?: Record<string, string>;
  billingAddress?: {
    name: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postal_code: string;
    country: string;
    email: string;
    phone?: string;
  };
}

/**
 * Free enrollment response interface
 */
export interface FreeEnrollmentResponse {
  type: 'free_enrollment';
  enrollment: {
    id: string;
    status: EnrollmentStatus;
    enrolledAt: string;
  };
  course: {
    id: string;
    title: string;
    slug: string;
    price: number;
  };
  message: string;
}

/**
 * Paid enrollment response interface
 */
export interface PaidEnrollmentResponse {
  type: 'paid_enrollment';
  payment: {
    id: string;
    amount: string;
    currency: string;
    status: PaymentStatus;
  };
  razorpay: {
    orderId: string;
    amount: number;
    currency: string;
  };
  course: {
    id: string;
    title: string;
    price: string;
  };
  paymentId: string;
  message: string;
}

/**
 * Union type for enrollment responses
 */
export type EnrollmentResponse =
  | FreeEnrollmentResponse
  | PaidEnrollmentResponse;
