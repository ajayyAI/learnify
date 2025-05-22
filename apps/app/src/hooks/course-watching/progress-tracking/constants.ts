/**
 * Constants for progress tracking
 */

/**
 * Storage keys for persisted data
 */
export const STORAGE_KEYS = {
  PROGRESS_DATA: 'learnify:progress-data',
  OFFLINE_UPDATES: 'learnify:offline-progress-updates',
};

/**
 * Progress threshold for considering content as completed (0-1)
 */
export const PROGRESS_THRESHOLD = 0.95;

/**
 * Size of video segments in seconds for tracking watched portions
 */
export const VIDEO_SEGMENT_SIZE_SECONDS = 5;

/**
 * Throttle time for progress updates in milliseconds
 */
export const PROGRESS_UPDATE_THROTTLE_MS = 5000;

/**
 * Auto-completion time for documents in milliseconds
 */
export const DOCUMENT_AUTO_COMPLETE_MS = 7000;

/**
 * API configuration defaults
 */
export const API_CONFIG = {
  MAX_RETRIES: 3,
  RETRY_DELAY_MS: 2000,
  BATCH_SIZE: 10,
  OFFLINE_SUPPORT: true,
};
