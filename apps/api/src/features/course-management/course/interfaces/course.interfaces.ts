import { Course, CourseLevel, PublishStatus } from "@prisma/client";

/**
 * Interface for course validation results
 */
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

/**
 * Interface for course metrics
 */
export interface CourseMetrics {
  totalDurationSeconds: number;
  totalLessonCount: number;
}

/**
 * Interface for course search parameters
 */
export interface CourseSearchParams {
  categoryId?: string;
  creatorId?: string;
  level?: CourseLevel;
  status?: PublishStatus;
  searchTerm?: string;
}

/**
 * Interface for dependency count when checking course dependencies
 */
export interface DependencyCount {
  activeEnrollments?: number;
  pendingPayments?: number;
}

export class CourseStatusResponse {
  course: Course;
  previousStatus: PublishStatus;
  statusChangedAt: Date;
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}
