/**
 * Progress Tracking Module
 *
 * A modular system for tracking user progress across different content types.
 * Provides hooks and context for managing progress with optimistic updates and
 * backend synchronization.
 */

// Re-export public API
export * from './constants';
export * from './types';
export * from './store';
export * from './api-client';
export * from './hooks';
export * from './context/progress-context';

// Export utility classes
export { SegmentsTracker } from './utils/segments-tracker';
