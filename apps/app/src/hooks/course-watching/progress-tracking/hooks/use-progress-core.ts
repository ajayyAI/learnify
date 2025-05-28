'use client';

import type { ContentType } from '@learnify/types';
import { useCallback, useEffect, useRef } from 'react';
import { ProgressApiClient } from '../api-client';
import { useProgressStore } from '../store';
import type {
  ProgressData,
  ProgressManagerOptions,
  ProgressUpdateRequest,
} from '../types';

/**
 * Core hook for progress tracking functionality
 * Handles the connection between store and API
 */
export function useProgressCore(options: ProgressManagerOptions = {}) {
  const { isEnrolled = false } = options;

  // Get store methods
  const { updateProgress: storeUpdateProgress, getProgress } =
    useProgressStore();

  // Create API client
  const apiClientRef = useRef<ProgressApiClient>(
    ProgressApiClient.getInstance()
  );

  /**
   * Updates progress with optimistic updates and backend sync
   */
  const updateProgress = useCallback(
    (
      courseId: string,
      lessonId: string,
      contentType: ContentType,
      data: Partial<ProgressUpdateRequest>
    ): void => {
      // Update local state immediately (optimistic update)
      storeUpdateProgress(lessonId, {
        courseId,
        contentType,
        ...data,
        lastUpdated: Date.now(),
      });

      // Sync with backend if enrolled
      if (
        isEnrolled &&
        data.progressPercentage !== undefined &&
        data.lastPositionSeconds !== undefined &&
        data.durationSeconds !== undefined
      ) {
        apiClientRef.current.queueProgressUpdate(courseId, lessonId, {
          progressPercentage: Math.floor(data.progressPercentage),
          lastPositionSeconds: Math.floor(data.lastPositionSeconds),
          durationSeconds: Math.floor(data.durationSeconds),
        });
      }
    },
    [isEnrolled, storeUpdateProgress]
  );

  /**
   * Gets progress for a lesson
   */
  const getProgressData = useCallback(
    (lessonId: string): ProgressData | undefined => {
      return getProgress(lessonId);
    },
    [getProgress]
  );

  /**
   * Processes any pending updates synchronously
   */
  const processQueue = useCallback((): void => {
    apiClientRef.current.processQueueSync();
  }, []);

  /**
   * Cleans up resources
   */
  const cleanup = useCallback((): void => {
    apiClientRef.current.cleanup();
  }, []);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      processQueue();
      cleanup();
    };
  }, [cleanup, processQueue]);

  return {
    updateProgress,
    getProgressData,
    processQueue,
    cleanup,
  };
}
