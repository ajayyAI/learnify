'use client';

import { useProgressStore } from '@/store/progress';
import { ContentType } from '@learnify/types';
import type { UpdateLessonProgressRequest } from '@learnify/types';
import { useCallback } from 'react';
import { DOCUMENT_COMPLETION_TIME_SECONDS } from './constants';
import { ProgressUpdateFormatter } from './progress-update-formatter';
import type {
  ProgressTrackingState,
  UseProgressTrackingOptions,
} from './types';

/**
 * Hook for document-specific progress tracking functionality
 */
export function useDocumentTracking(
  options: UseProgressTrackingOptions,
  state: ProgressTrackingState,
  throttledApiUpdate: (data: UpdateLessonProgressRequest) => void,
  debouncedDocumentCompletion: { (): void; cancel: () => void }
): {
  updateDocumentProgress: () => void;
  markDocumentComplete: () => void;
} {
  const { lessonId, contentType, isCompleted, isEnrolled, onProgressUpdate } =
    options;
  const { updateProgress } = useProgressStore();
  const { timeSpentRef, hasUpdatedRef } = state;

  // Track document interaction and progress
  const updateDocumentProgress = useCallback(() => {
    if (isCompleted || !isEnrolled || contentType !== ContentType.DOCUMENT) {
      return;
    }

    // Calculate time spent so far
    const timeSpentSeconds = Math.round(timeSpentRef.current / 1000);

    // Update local store
    updateProgress(lessonId, {
      timeSpent: timeSpentRef.current,
      isCompleted: false,
    });

    // Throttled API update with current progress using formatter
    throttledApiUpdate(
      ProgressUpdateFormatter.formatDocumentProgress({
        isCompleted: false,
        progressPercentage: Math.min(
          Math.round(
            (timeSpentSeconds / DOCUMENT_COMPLETION_TIME_SECONDS) * 100
          ),
          99
        ), // Cap at 99% until marked complete
      })
    );

    // Start the completion timer
    debouncedDocumentCompletion();
  }, [
    contentType,
    isCompleted,
    isEnrolled,
    lessonId,
    throttledApiUpdate,
    updateProgress,
    debouncedDocumentCompletion,
    timeSpentRef,
  ]);

  // Mark document as complete immediately (for explicit user action)
  const markDocumentComplete = useCallback(() => {
    if (
      !onProgressUpdate ||
      !isEnrolled ||
      hasUpdatedRef.current ||
      contentType !== ContentType.DOCUMENT
    ) {
      return;
    }

    // Cancel any pending completion
    debouncedDocumentCompletion.cancel();

    // Mark as completed using formatter
    onProgressUpdate(
      lessonId,
      ProgressUpdateFormatter.formatDocumentCompletion()
    );

    // Update local state
    updateProgress(lessonId, {
      isCompleted: true,
    });

    hasUpdatedRef.current = true;
  }, [
    contentType,
    debouncedDocumentCompletion,
    isEnrolled,
    lessonId,
    onProgressUpdate,
    updateProgress,
    hasUpdatedRef,
    // timeSpentRef is no longer used since we're using the formatter
  ]);

  return {
    updateDocumentProgress,
    markDocumentComplete,
  };
}
