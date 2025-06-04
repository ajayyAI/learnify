import type { CourseLevel, PublishStatus } from './course';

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
  skip?: number;
  take?: number;
  orderByField?:
    | 'enrolledAt'
    | 'lastAccessedAt'
    | 'progressPercentage'
    | 'updatedAt';
  orderByDirection?: 'asc' | 'desc';
  status?: string;
  includeProgress?: boolean;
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

export enum PaymentStatus {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
  PARTIALLY_REFUNDED = 'PARTIALLY_REFUNDED',
  DISPUTED = 'DISPUTED',
  CANCELLED = 'CANCELLED',
}

export enum EnrollmentStatus {
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  EXPIRED = 'EXPIRED',
  REFUNDED = 'REFUNDED',
  CANCELED = 'CANCELED',
  PENDING = 'PENDING',
}
