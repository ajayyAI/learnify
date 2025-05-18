/**
 * Cache configuration constants for course watching
 */
export const CACHE_CONFIG = {
  // Stale times
  METADATA_STALE_TIME: 10 * 60 * 1000, // 10 minutes
  STRUCTURE_STALE_TIME: 5 * 60 * 1000, // 5 minutes
  LESSON_STALE_TIME: 5 * 60 * 1000, // 5 minutes
  PROGRESS_STALE_TIME: 1 * 60 * 1000, // 1 minute

  // Progress update debounce
  PROGRESS_UPDATE_DEBOUNCE: 2000, // 2 seconds
};

/**
 * Local storage keys for course watching
 */
export const STORAGE_KEYS = {
  COMPLETION_CELEBRATION_SHOWN: 'learnify_course_completion_shown', // Format: courseId_userId
};
