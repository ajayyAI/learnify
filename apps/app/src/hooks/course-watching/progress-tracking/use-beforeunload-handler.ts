'use client';

import { useProgressStore } from '@/store/progress';
import type { UpdateLessonProgressRequest } from '@learnify/types';
import { useEffect } from 'react';
import type {
  ProgressTrackingState,
  UseProgressTrackingOptions,
} from './types';

/**
 * Hook for handling beforeunload events to save progress when user leaves
 */
export function useBeforeunloadHandler(
  options: UseProgressTrackingOptions,
  state: ProgressTrackingState,
  throttledApiUpdate: {
    (data: UpdateLessonProgressRequest): void;
    cancel: () => void;
  }
): void {
  const { lessonId, courseId, isEnrolled, onProgressUpdate } = options;
  const { updateProgress } = useProgressStore();
  const { lastPositionRef, timeSpentRef, durationRef, hasUpdatedRef } = state;

  // Handle beforeunload event to save progress when user leaves
  useEffect(() => {
    const handleBeforeUnload = () => {
      // Force immediate progress update when user leaves
      if (lastPositionRef.current <= 0 || hasUpdatedRef.current) {
        return;
      }

      // Cancel throttled update
      throttledApiUpdate.cancel();

      // Calculate progress percentage
      const progressPercentage = Math.min(
        Math.round(
          (lastPositionRef.current / (durationRef.current || 1)) * 100
        ),
        99
      );

      // Update Zustand store (which persists to localStorage automatically)
      updateProgress(lessonId, {
        lastPosition: lastPositionRef.current,
        timeSpent: timeSpentRef.current,
        duration: durationRef.current,
        progressPercentage: progressPercentage,
      });

      // If we have the courseId, try to use sendBeacon for more reliable data sending
      if (!onProgressUpdate || !isEnrolled || !courseId) {
        return;
      }

      const data: UpdateLessonProgressRequest = {
        isCompleted: false,
        progressPercentage: progressPercentage,
        timeSpentSeconds: Math.round(timeSpentRef.current / 1000),
        lastPositionSeconds: Math.round(lastPositionRef.current),
      };

      try {
        // Use sendBeacon for more reliable data sending during page unload
        const blob = new Blob([JSON.stringify(data)], {
          type: 'application/json',
        });
        navigator.sendBeacon(
          `/api/courses/${courseId}/lessons/${lessonId}/progress`,
          blob
        );
      } catch (_) {
        // Silent error handling - we already saved to localStorage via Zustand
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [
    courseId,
    isEnrolled,
    lessonId,
    onProgressUpdate,
    throttledApiUpdate,
    updateProgress,
    lastPositionRef,
    timeSpentRef,
    durationRef,
    hasUpdatedRef,
  ]);
}
