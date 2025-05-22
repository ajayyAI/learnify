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
  const { syncEnabled = true, isEnrolled = false } = options;

  // Get store methods
  const {
    updateProgress: storeUpdateProgress,
    markLessonComplete: _storeMarkComplete,
    getProgress,
  } = useProgressStore();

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

      // Sync with backend if enrolled and sync is enabled
      if (isEnrolled && syncEnabled) {
        apiClientRef.current.queueProgressUpdate(courseId, lessonId, {
          lessonId, // Explicitly include lessonId to satisfy type requirements
          ...data,
        });
      }
    },
    [isEnrolled, storeUpdateProgress, syncEnabled]
  );

  /**
   * Marks a lesson as complete
   */
  const markComplete = useCallback(
    (courseId: string, lessonId: string, contentType: ContentType): void => {
      // Update local state immediately
      storeUpdateProgress(lessonId, {
        courseId,
        contentType,
        isCompleted: true,
        progressPercentage: 100,
        lastUpdated: Date.now(),
      });

      // Sync with backend if enrolled and sync is enabled
      if (isEnrolled && syncEnabled) {
        apiClientRef.current.markLessonComplete(
          courseId,
          lessonId,
          contentType
        );
      }
    },
    [isEnrolled, storeUpdateProgress, syncEnabled]
  );

  /**
   * Marks a lesson as incomplete
   */
  const markIncomplete = useCallback(
    (courseId: string, lessonId: string, contentType: ContentType): void => {
      // Update local state immediately
      storeUpdateProgress(lessonId, {
        courseId,
        contentType,
        isCompleted: false,
        progressPercentage: 0,
        lastUpdated: Date.now(),
      });

      // Sync with backend if enrolled and sync is enabled
      if (isEnrolled && syncEnabled) {
        apiClientRef.current.queueProgressUpdate(courseId, lessonId, {
          lessonId,
          isCompleted: false,
          progressPercentage: 0,
        });
      }
    },
    [isEnrolled, storeUpdateProgress, syncEnabled]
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
    markComplete,
    markIncomplete,
    getProgressData,
    processQueue,
    cleanup,
  };
}
