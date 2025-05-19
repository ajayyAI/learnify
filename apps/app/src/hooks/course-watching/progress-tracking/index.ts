'use client';

/**
 * Progress Tracking Module
 *
 * This module provides hooks and utilities for tracking user progress
 * in video and document lessons. It has been refactored into smaller,
 * more maintainable files while preserving the same functionality.
 */

// Export main hook
export { useProgressTracking } from './use-progress-tracking';

// Export types
export type {
  ProgressTrackingResult,
  UseProgressTrackingOptions,
} from './types';

// Export constants
export {
  PROGRESS_THRESHOLD,
  MIN_POSITION_TO_RESUME,
  MAX_POSITION_AGE_MS,
  DOCUMENT_COMPLETION_TIME_SECONDS,
} from './constants';
