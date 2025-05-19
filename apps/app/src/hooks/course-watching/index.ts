'use client';

/**
 * Course Watching Hooks
 *
 * This module provides hooks for course watching functionality.
 * It has been refactored into smaller, more maintainable files
 * while preserving the same working mechanism.
 */

// Export all hooks
export { useCourseMetadata } from './use-course-metadata';
export { useCourseDetails } from './use-course-details';
export { useCourseStructure } from './use-course-structure';
export { useLessonDetails } from './use-lesson-details';
export { useUserProgress } from './use-user-progress';
export { useLectureNavigation } from './use-lecture-navigation';
export { useLessonProgress } from './use-lesson-progress';
export { useCourseWatching } from './use-course-watching';

// Re-export progress tracking types and constants
export {
  PROGRESS_THRESHOLD,
  MIN_POSITION_TO_RESUME,
  MAX_POSITION_AGE_MS,
  DOCUMENT_COMPLETION_TIME_SECONDS,
} from './progress-tracking';
