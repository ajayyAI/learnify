'use client';

import { useProgressStore } from '@/store/progress';
import { ContentType } from '@learnify/types';
import type { UpdateLessonProgressRequest } from '@learnify/types';
import { debounce, throttle } from 'lodash';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  API_THROTTLE_TIME_MS,
  DOCUMENT_COMPLETION_DEBOUNCE_MS,
  MAX_POSITION_AGE_MS,
  MIN_POSITION_TO_RESUME,
  PROGRESS_THRESHOLD,
  TIME_TRACKING_INTERVAL_MS,
  VIDEO_SEGMENT_SIZE_SECONDS,
} from './constants';
import { ProgressUpdateFormatter } from './progress-update-formatter';
import type {
  ProgressTrackingState,
  UseProgressTrackingOptions,
} from './types';
import { WatchedSegmentsTracker } from './watched-segments';

/**
 * Hook for initializing core progress tracking state and utilities
 */
export function useTrackingCore({
  lessonId,
  contentType,
  isCompleted = false,
  isEnrolled = false,
  onProgressUpdate,
}: UseProgressTrackingOptions): {
  state: ProgressTrackingState;
  throttledApiUpdate: ReturnType<typeof throttle>;
  debouncedDocumentCompletion: ReturnType<typeof debounce>;
  updateTimeSpent: () => void;
} {
  // Local refs for tracking
  const timeSpentRef = useRef(0);
  const lastPositionRef = useRef(0);
  const durationRef = useRef(0);
  const startTimeRef = useRef(Date.now());
  const hasUpdatedRef = useRef(isCompleted);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const playerRef = useRef<HTMLMediaElement | null>(null);

  // Industry-standard watched segments tracking
  const segmentsTrackerRef = useRef<WatchedSegmentsTracker>(
    new WatchedSegmentsTracker(VIDEO_SEGMENT_SIZE_SECONDS)
  );
  const isPlayingRef = useRef(false);
  const minWatchTimeReachedRef = useRef(false);
  const initialProgressSentRef = useRef(false);

  // State for smart resume
  const [showSmartResume, setShowSmartResume] = useState(false);

  // Get progress from Zustand store
  const { updateProgress, getProgress } = useProgressStore();

  // Get saved progress from store
  const savedProgress = getProgress(lessonId);

  // Create throttled API update function with industry-standard approach
  const throttledApiUpdate = useRef(
    throttle((data: UpdateLessonProgressRequest) => {
      // Only send updates if not already marked as updated (industry standard)
      if (onProgressUpdate && isEnrolled && !hasUpdatedRef.current) {
        // For videos, mark initial progress as sent
        if (
          contentType === ContentType.VIDEO &&
          !initialProgressSentRef.current
        ) {
          initialProgressSentRef.current = true;
          // No return statement - allow updates to proceed
        }

        // Use the centralized formatter to sanitize the data
        const validatedData =
          ProgressUpdateFormatter.sanitizeProgressUpdate(data);

        // Update API
        onProgressUpdate(lessonId, validatedData);

        // Update Zustand store (which persists to localStorage automatically)
        updateProgress(lessonId, {
          lastPosition: validatedData.lastPositionSeconds || 0,
          timeSpent: timeSpentRef.current,
          isCompleted: validatedData.isCompleted || false,
          duration: durationRef.current,
          progressPercentage: validatedData.progressPercentage,
          // Store watched segments state for persistence
          watchedSegments: segmentsTrackerRef.current?.getState() || null,
        });
      }
    }, API_THROTTLE_TIME_MS)
  ).current;

  // Create debounced completion function for documents
  const debouncedDocumentCompletion = useRef(
    debounce(() => {
      if (
        contentType === ContentType.DOCUMENT &&
        onProgressUpdate &&
        isEnrolled &&
        !hasUpdatedRef.current
      ) {
        // Use the centralized formatter for document completion
        onProgressUpdate(
          lessonId,
          ProgressUpdateFormatter.formatDocumentCompletion()
        );
        hasUpdatedRef.current = true;
      }
    }, DOCUMENT_COMPLETION_DEBOUNCE_MS)
  ).current;

  // Update time spent
  const updateTimeSpent = useCallback(() => {
    if (isCompleted) return;

    const now = Date.now();
    const elapsed = (now - startTimeRef.current) / 1000;
    timeSpentRef.current += elapsed;
    startTimeRef.current = now;

    // Update local store
    updateProgress(lessonId, {
      timeSpent: timeSpentRef.current,
    });

    // For documents, start the completion timer
    if (contentType === ContentType.DOCUMENT) {
      debouncedDocumentCompletion();
    }
  }, [
    contentType,
    debouncedDocumentCompletion,
    isCompleted,
    lessonId,
    updateProgress,
  ]);

  // Initialize from Zustand store on mount
  useEffect(() => {
    // Skip if already completed or not a video
    if (isCompleted || contentType !== ContentType.VIDEO || !savedProgress) {
      return;
    }

    // Check if we have valid saved position data that's not too old (within 30 days)
    const hasValidPosition =
      savedProgress.lastPosition > MIN_POSITION_TO_RESUME &&
      Date.now() - savedProgress.lastUpdated < MAX_POSITION_AGE_MS;

    if (!hasValidPosition) {
      return;
    }

    // Update refs with saved data
    lastPositionRef.current = savedProgress.lastPosition;
    timeSpentRef.current = savedProgress.timeSpent || 0;

    if (savedProgress.duration) {
      durationRef.current = savedProgress.duration;

      // Initialize segments tracker with duration
      segmentsTrackerRef.current.initialize(savedProgress.duration);

      // Import saved watched segments if available
      if (savedProgress.watchedSegments) {
        segmentsTrackerRef.current.importState(savedProgress.watchedSegments);
      }
    }

    // Show smart resume dialog if position is not at the end
    const notNearEnd =
      savedProgress.duration &&
      savedProgress.lastPosition / savedProgress.duration < PROGRESS_THRESHOLD;

    if (notNearEnd) {
      setShowSmartResume(true);
    }
  }, [contentType, isCompleted, savedProgress]);

  // Start tracking on mount
  useEffect(() => {
    // Reset tracking state when lesson changes
    timeSpentRef.current = 0;
    // Don't reset lastPositionRef here to allow smart resume
    startTimeRef.current = Date.now();
    hasUpdatedRef.current = isCompleted;
    initialProgressSentRef.current = false;
    minWatchTimeReachedRef.current = false;

    // Initialize segments tracker if we have duration
    if (durationRef.current > 0) {
      segmentsTrackerRef.current.initialize(durationRef.current);
    }

    // Set up interval for tracking time spent
    intervalRef.current = setInterval(
      updateTimeSpent,
      TIME_TRACKING_INTERVAL_MS
    );

    return () => {
      // Clean up on unmount
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }

      // Final update before unmounting
      updateTimeSpent();

      // Cancel any pending debounced/throttled calls
      debouncedDocumentCompletion.cancel();
      throttledApiUpdate.cancel();
    };
  }, [
    isCompleted,
    updateTimeSpent,
    debouncedDocumentCompletion,
    throttledApiUpdate,
  ]);

  return {
    state: {
      playerRef,
      timeSpentRef,
      lastPositionRef,
      durationRef,
      startTimeRef,
      hasUpdatedRef,
      intervalRef,
      showSmartResume,
      setShowSmartResume,
      segmentsTrackerRef,
      isPlayingRef,
      minWatchTimeReachedRef,
    },
    throttledApiUpdate,
    debouncedDocumentCompletion,
    updateTimeSpent,
  };
}
