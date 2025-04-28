import { CourseLevel, PublishStatus } from "@prisma/client";

/**
 * DTO for enrollment with course details
 * Streamlined to include only essential data needed for the enrolled courses UI
 */
export interface EnrollmentWithCourseDto {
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
}
