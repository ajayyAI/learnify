'use client';

import { useProgressStore } from '@/store/progress';
import { ContentType } from '@learnify/types';
import type { UpdateLessonProgressRequest } from '@learnify/types';
import { useCallback } from 'react';
import {
  MIN_WATCH_TIME_BEFORE_TRACKING,
  PROGRESS_THRESHOLD,
  getMinSegmentsForCompletion,
} from './constants';
import { ProgressUpdateFormatter } from './progress-update-formatter';
import type {
  ProgressTrackingState,
  UseProgressTrackingOptions,
} from './types';
import type { WatchedSegmentsState } from './watched-segments';

/**
 * Hook for video-specific progress tracking functionality
 */
export function useVideoTracking(
  options: UseProgressTrackingOptions,
  state: ProgressTrackingState,
  throttledApiUpdate: (data: UpdateLessonProgressRequest) => void
): {
  updateVideoProgress: (currentTime: number, duration: number) => void;
  handleVideoEnded: () => void;
  handleVideoPlay: () => void;
  handleVideoPause: () => void;
  setPlayerRef: (player: HTMLMediaElement | null) => void;
  getWatchedSegmentsState: () => WatchedSegmentsState | null;
} {
  const { lessonId, contentType, isEnrolled, onProgressUpdate } = options;
  const { updateProgress } = useProgressStore();
  const {
    playerRef,
    timeSpentRef,
    lastPositionRef,
    durationRef,
    hasUpdatedRef,
    segmentsTrackerRef,
    isPlayingRef,
    minWatchTimeReachedRef,
  } = state;

  // Industry-standard video progress tracking
  // This is necessarily complex to handle all edge cases in video tracking
  const updateVideoProgress = useCallback(
    (currentTime: number, duration: number) => {
      if (!isEnrolled || contentType !== ContentType.VIDEO) {
        return;
      }

      // Set minWatchTimeReachedRef once minimum watch time is reached
      // This follows industry standards to prevent excessive API calls
      if (
        !minWatchTimeReachedRef.current &&
        timeSpentRef.current >= MIN_WATCH_TIME_BEFORE_TRACKING * 1000
      ) {
        minWatchTimeReachedRef.current = true;
      }

      // Initialize segments tracker if duration changed
      if (duration > 0 && duration !== durationRef.current) {
        segmentsTrackerRef.current.initialize(duration);
      }

      // Store current position and duration
      lastPositionRef.current = currentTime;
      durationRef.current = duration;

      // Update watched segments tracker with current state
      segmentsTrackerRef.current.update(currentTime, isPlayingRef.current);

      // Get watched segments state
      const segmentsState = segmentsTrackerRef.current.getState();

      // Calculate progress based on watched segments (industry standard)
      // This prevents users from skipping to the end to mark as complete
      const watchedPercentage = segmentsState.watchedPercentage;
      const progressPercentage = Math.min(Math.round(watchedPercentage), 100);

      // Determine if video is completed based on watched segments
      // Only mark as complete if enough segments have been watched AND threshold is met
      // For short videos, use adaptive segment calculation
      const minRequiredSegments = getMinSegmentsForCompletion(duration);
      const hasWatchedEnoughSegments =
        segmentsState.watchedSegments >= minRequiredSegments;
      const hasReachedThreshold = watchedPercentage >= PROGRESS_THRESHOLD * 100;
      const isVideoCompleted = hasWatchedEnoughSegments && hasReachedThreshold;

      // Update local Zustand store (persists to localStorage automatically)
      updateProgress(lessonId, {
        lastPosition: currentTime,
        duration: duration,
        progressPercentage: progressPercentage,
        isCompleted: isVideoCompleted,
        watchedSegments: segmentsState,
        // lastUpdated is automatically added by the store
      });

      // Only send API updates if playing and after minimum watch time (industry standard)
      if (isPlayingRef.current && minWatchTimeReachedRef.current) {
        // Throttled API update with validated data using formatter
        throttledApiUpdate(
          ProgressUpdateFormatter.formatVideoProgress({
            isCompleted: isVideoCompleted,
            progressPercentage: progressPercentage,
            lastPositionSeconds: Math.round(currentTime),
          })
        );
      }

      // If completed, mark as updated
      if (isVideoCompleted) {
        hasUpdatedRef.current = true;
      }
    },
    [
      contentType,
      isEnrolled,
      lessonId,
      throttledApiUpdate,
      updateProgress,
      lastPositionRef,
      durationRef,
      timeSpentRef,
      hasUpdatedRef,
      segmentsTrackerRef,
      isPlayingRef,
      minWatchTimeReachedRef,
    ]
  );

  // Industry-standard handling of video end event
  // This is necessarily complex to handle all edge cases in video tracking
  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  const handleVideoEnded = useCallback(() => {
    if (!onProgressUpdate || !isEnrolled) return;

    const duration = durationRef.current || 0;
    if (duration <= 0) return;

    // Get watched segments state for accurate completion tracking
    const segmentsState = segmentsTrackerRef.current.getState();

    // Determine if video is completed based on watched segments
    // This is the industry standard approach used by platforms like Udemy and Coursera
    // For short videos, use adaptive segment calculation
    const minRequiredSegments = getMinSegmentsForCompletion(duration);
    const hasWatchedEnoughSegments =
      segmentsState.watchedSegments >= minRequiredSegments;
    const hasReachedThreshold =
      segmentsState.watchedPercentage >= PROGRESS_THRESHOLD * 100;
    const shouldMarkCompleted = hasWatchedEnoughSegments && hasReachedThreshold;

    // Calculate progress percentage based on watched segments
    const progressPercentage = Math.min(
      Math.round(segmentsState.watchedPercentage),
      100
    );

    // Update progress based on actual watch time and segments using formatter
    onProgressUpdate(
      lessonId,
      ProgressUpdateFormatter.formatVideoProgress({
        isCompleted: shouldMarkCompleted,
        progressPercentage: shouldMarkCompleted ? 100 : progressPercentage,
        lastPositionSeconds: shouldMarkCompleted
          ? 0
          : Math.round(lastPositionRef.current || 0), // Only reset if completed
      })
    );

    // Update local Zustand store
    updateProgress(lessonId, {
      isCompleted: shouldMarkCompleted,
      progressPercentage: shouldMarkCompleted ? 100 : progressPercentage,
      lastPosition: shouldMarkCompleted ? 0 : lastPositionRef.current, // Only reset if completed
      duration: duration,
      watchedSegments: segmentsState,
    });

    if (shouldMarkCompleted) {
      hasUpdatedRef.current = true;
    }

    // Update playing state
    isPlayingRef.current = false;
  }, [
    isEnrolled,
    lessonId,
    onProgressUpdate,
    updateProgress,
    timeSpentRef,
    durationRef,
    hasUpdatedRef,
    lastPositionRef,
    segmentsTrackerRef, // Add missing dependency
  ]);

  // Handle video play event
  const handleVideoPlay = useCallback(() => {
    isPlayingRef.current = true;
  }, [isPlayingRef]);

  // Handle video pause event
  const handleVideoPause = useCallback(() => {
    isPlayingRef.current = false;
  }, [isPlayingRef]);

  // Set player reference for external access
  const setPlayerRef = useCallback(
    (player: HTMLMediaElement | null) => {
      playerRef.current = player;
    },
    [playerRef]
  );

  // Get watched segments state for external access
  const getWatchedSegmentsState = useCallback(() => {
    return segmentsTrackerRef.current?.getState() || null;
  }, [segmentsTrackerRef]);

  return {
    updateVideoProgress,
    handleVideoEnded,
    handleVideoPlay,
    handleVideoPause,
    setPlayerRef,
    getWatchedSegmentsState,
  };
}
