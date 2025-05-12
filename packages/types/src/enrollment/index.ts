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
