import { CourseLevel, PublishStatus } from '@prisma/client';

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
