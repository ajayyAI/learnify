'use client';

import type {
  ProgressTrackingResult,
  UseProgressTrackingOptions,
} from './types';
import { useBeforeunloadHandler } from './use-beforeunload-handler';
import { useDocumentTracking } from './use-document-tracking';
import { useSmartResume } from './use-smart-resume';
import { useTrackingCore } from './use-tracking-core';
import { useVideoTracking } from './use-video-tracking';

/**
 * Hook for tracking progress in video and document lessons
 * Implements industry standards for progress tracking with proper debouncing and throttling
 *
 * @param options Configuration options
 * @returns Functions for updating progress
 */
export function useProgressTracking(
  options: UseProgressTrackingOptions
): ProgressTrackingResult {
  // Initialize core tracking state and utilities
  const { state, throttledApiUpdate, debouncedDocumentCompletion } =
    useTrackingCore(options);

  // Initialize video tracking
  const {
    updateVideoProgress,
    handleVideoEnded,
    setPlayerRef,
    handleVideoPlay,
    handleVideoPause,
    getWatchedSegmentsState,
  } = useVideoTracking(options, state, throttledApiUpdate);

  // Initialize document tracking
  const { updateDocumentProgress, markDocumentComplete } = useDocumentTracking(
    options,
    state,
    throttledApiUpdate,
    debouncedDocumentCompletion
  );

  // Initialize smart resume
  const { showSmartResume, handleSmartResume, handleRestartVideo } =
    useSmartResume(state);

  // Set up beforeunload handler
  useBeforeunloadHandler(options, state, throttledApiUpdate);

  return {
    updateVideoProgress,
    handleVideoEnded,
    updateDocumentProgress,
    markDocumentComplete,
    setPlayerRef,
    showSmartResume,
    handleSmartResume,
    handleRestartVideo,
    lastPosition: state.lastPositionRef.current,
    handleVideoPlay,
    handleVideoPause,
    getWatchedSegmentsState,
  };
}
