import type { CourseLevel, PublishStatus } from '@learnify/types';

/**
 * Extended enrollment type that includes course details
 * for displaying in the enrolled courses UI
 * Streamlined to include only essential data
 */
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
