/**
 * Progress tracking constants
 */

/** 85% progress is considered complete - industry standard */
export const PROGRESS_THRESHOLD = 0.85;

/** Minimum seconds to trigger resume overlay */
export const MIN_POSITION_TO_RESUME = 10;

/** 30 days in milliseconds */
export const MAX_POSITION_AGE_MS = 30 * 24 * 60 * 60 * 1000;

/** Throttle time for API updates (in milliseconds) */
export const API_THROTTLE_TIME_MS = 5000;

/** Debounce time for document completion (in milliseconds) */
export const DOCUMENT_COMPLETION_DEBOUNCE_MS = 5000;

/** Time interval for tracking time spent (in milliseconds) */
export const TIME_TRACKING_INTERVAL_MS = 1000;

/** Time in seconds after which a document is considered complete (for short documents) */
export const DOCUMENT_COMPLETION_TIME_SECONDS = 30;

/** Minimum percentage of estimated reading time to mark document as complete */
export const MIN_DOCUMENT_COMPLETION_PERCENTAGE = 0.4; // 40% of estimated time

/** Maximum percentage of estimated reading time to mark document as complete */
export const MAX_DOCUMENT_COMPLETION_PERCENTAGE = 0.75; // 75% of estimated time

/** Minimum time in seconds before auto-completing a document */
export const MIN_DOCUMENT_COMPLETION_TIME_SECONDS = 15;

/** Maximum time in seconds before auto-completing a document */
export const MAX_DOCUMENT_COMPLETION_TIME_SECONDS = 300; // 5 minutes

/** Size of each video segment in seconds - adaptive based on video length */
export const VIDEO_SEGMENT_SIZE_SECONDS = 5;

/** Minimum watch time before tracking begins (in seconds) */
export const MIN_WATCH_TIME_BEFORE_TRACKING = 1;

/** Minimum time in a segment to mark it as watched (in seconds) */
export const MIN_TIME_IN_SEGMENT = 0.5;

/** Delay before sending first progress update (in milliseconds) */
export const INITIAL_PROGRESS_DELAY_MS = 3000;

/** Minimum number of segments that must be watched for completion - adaptive */
export const getMinSegmentsForCompletion = (duration: number): number => {
  // For short videos (under 30 seconds), require fewer segments
  if (duration <= 30) {
    return Math.max(1, Math.floor(duration / VIDEO_SEGMENT_SIZE_SECONDS) - 1);
  }

  // For regular videos, require at least 3 segments
  return 3;
};

/** Legacy constant for backward compatibility */
export const MIN_SEGMENTS_FOR_COMPLETION = 3;
