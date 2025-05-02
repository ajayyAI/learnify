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
