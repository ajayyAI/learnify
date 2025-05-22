'use client';

import { ContentType } from '@learnify/types';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PROGRESS_THRESHOLD, VIDEO_SEGMENT_SIZE_SECONDS } from '../constants';
import type {
  ProgressData,
  VideoPlayerProps,
  VideoProgressData,
  VideoResumeOptions,
} from '../types';
import { SegmentsTracker } from '../utils/segments-tracker';

/**
 * Options for the useVideoTracking hook
 */
export interface VideoTrackingOptions {
  readonly courseId: string;
  readonly lessonId: string;
  readonly initialProgress?: ProgressData | undefined;
  readonly onProgressUpdate?: (
    progressPercentage: number,
    currentTime: number,
    duration: number
  ) => void;
  readonly onComplete?: () => void;
  readonly autoStart?: boolean;
}

/**
 * Hook for tracking video progress
 * Handles video player events and calculates progress
 */
export function useVideoTracking({
  initialProgress,
  onProgressUpdate,
  onComplete,
  autoStart = false,
}: VideoTrackingOptions) {
  // Player reference
  const playerRef = useRef<HTMLVideoElement>(null);

  // State
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(
    initialProgress?.progressPercentage ?? 0
  );
  const [isCompleted, setIsCompleted] = useState(
    initialProgress?.isCompleted ?? false
  );
  const [duration, setDuration] = useState(
    (initialProgress as VideoProgressData)?.duration ?? 0
  );
  const [lastPosition, setLastPosition] = useState(
    (initialProgress as VideoProgressData)?.lastPosition ?? 0
  );
  const [showResumePrompt, setShowResumePrompt] = useState(false);

  // Tracking utilities
  const segmentsTrackerRef = useRef(
    new SegmentsTracker(VIDEO_SEGMENT_SIZE_SECONDS)
  );
  const lastUpdateTimeRef = useRef(0);
  const updateIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Store callback refs to avoid dependency changes
  const onProgressUpdateRef = useRef(onProgressUpdate);
  const onCompleteRef = useRef(onComplete);

  // Update callback refs when they change
  useEffect(() => {
    onProgressUpdateRef.current = onProgressUpdate;
    onCompleteRef.current = onComplete;
  }, [onProgressUpdate, onComplete]);

  // Initialize from saved progress
  useEffect(() => {
    if (!initialProgress) return;

    // Ensure we're working with video progress data
    if (initialProgress.contentType !== ContentType.VIDEO) return;

    const videoProgress = initialProgress as VideoProgressData;

    // Set initial state from saved progress
    setProgress(videoProgress.progressPercentage);
    setIsCompleted(videoProgress.isCompleted);
    setDuration(videoProgress.duration);
    setLastPosition(videoProgress.lastPosition);

    // If we have a valid last position, show resume prompt
    if (videoProgress.lastPosition > 10 && videoProgress.duration > 0) {
      const progressPercent =
        videoProgress.lastPosition / videoProgress.duration;

      // Only show resume prompt if not near the end
      if (progressPercent < PROGRESS_THRESHOLD) {
        setShowResumePrompt(true);
      }
    }

    // Import saved segments if available
    if (videoProgress.watchedSegments && videoProgress.duration > 0) {
      segmentsTrackerRef.current.initialize(videoProgress.duration);
      segmentsTrackerRef.current.importState(videoProgress.watchedSegments);
    }
  }, [initialProgress]);

  // Setup periodic progress updates
  useEffect(() => {
    const updateInterval = setInterval(() => {
      if (!isPlaying || !playerRef.current) return;

      const currentTime = playerRef.current.currentTime;
      const videoDuration = playerRef.current.duration;

      // Update segments tracker
      segmentsTrackerRef.current.update(currentTime, isPlaying);

      // Check if enough time has passed since last update (throttle)
      const now = Date.now();
      if (now - lastUpdateTimeRef.current < 5000) return;

      // Get current progress
      const segmentsState = segmentsTrackerRef.current.getState();
      const currentProgress = Math.min(
        Math.round(segmentsState.watchedPercentage),
        100
      );

      // Update local state
      setProgress(currentProgress);
      setLastPosition(currentTime);

      // Call progress update callback
      if (onProgressUpdateRef.current) {
        onProgressUpdateRef.current(
          currentProgress,
          currentTime,
          videoDuration
        );
      }

      // Update last update time
      lastUpdateTimeRef.current = now;
    }, 1000);

    updateIntervalRef.current = updateInterval;

    return () => {
      if (updateIntervalRef.current) {
        clearInterval(updateIntervalRef.current);
        updateIntervalRef.current = null;
      }
    };
  }, [isPlaying]);

  // Handle video play
  const handlePlay = useCallback(() => {
    setIsPlaying(true);

    // Dismiss resume prompt if shown
    if (showResumePrompt) {
      setShowResumePrompt(false);
    }
  }, [showResumePrompt]);

  // Handle video pause
  const handlePause = useCallback(() => {
    setIsPlaying(false);

    // Update progress immediately on pause
    if (playerRef.current) {
      const currentTime = playerRef.current.currentTime;
      const videoDuration = playerRef.current.duration;

      // Update segments tracker
      segmentsTrackerRef.current.update(currentTime, false);

      // Get current progress
      const segmentsState = segmentsTrackerRef.current.getState();
      const currentProgress = Math.min(
        Math.round(segmentsState.watchedPercentage),
        100
      );

      // Update local state
      setProgress(currentProgress);
      setLastPosition(currentTime);

      // Call progress update callback
      if (onProgressUpdateRef.current) {
        onProgressUpdateRef.current(
          currentProgress,
          currentTime,
          videoDuration
        );
      }
    }
  }, []);

  // Handle time update
  const handleTimeUpdate = useCallback(() => {
    if (!playerRef.current) return;

    const currentTime = playerRef.current.currentTime;

    // Update segments tracker
    segmentsTrackerRef.current.update(currentTime, isPlaying);

    // Update last position
    setLastPosition(currentTime);
  }, [isPlaying]);

  // Handle video ended
  const handleEnded = useCallback(() => {
    setIsPlaying(false);

    if (!playerRef.current) return;

    // Mark as completed
    setIsCompleted(true);
    setProgress(100);

    // Call completion callback
    if (onCompleteRef.current) {
      onCompleteRef.current();
    }
  }, []);

  // Handle seeking
  const handleSeeked = useCallback(() => {
    if (!playerRef.current) return;

    const currentTime = playerRef.current.currentTime;

    // Update segments tracker with new position
    segmentsTrackerRef.current.update(currentTime, isPlaying);

    // Update last position
    setLastPosition(currentTime);
  }, [isPlaying]);

  // Handle loaded metadata
  const handleLoadedMetadata = useCallback(() => {
    if (!playerRef.current) return;

    const videoDuration = playerRef.current.duration;

    // Initialize segments tracker with duration
    segmentsTrackerRef.current.initialize(videoDuration);

    // Set duration
    setDuration(videoDuration);

    // Auto-start if enabled
    if (autoStart && !showResumePrompt) {
      playerRef.current.play().catch(() => {
        // Auto-play prevented by browser
        setIsPlaying(false);
      });
    }
  }, [autoStart, showResumePrompt]);

  // Handle resume from last position
  const handleResumeFromPosition = useCallback(() => {
    if (!playerRef.current) return;

    // Set current time to last position
    playerRef.current.currentTime = lastPosition;

    // Start playing
    playerRef.current.play().catch(() => {
      // Play prevented by browser
      setIsPlaying(false);
    });

    // Dismiss resume prompt
    setShowResumePrompt(false);
  }, [lastPosition]);

  // Handle restart video
  const handleRestartVideo = useCallback(() => {
    if (!playerRef.current) return;

    // Reset to beginning
    playerRef.current.currentTime = 0;

    // Start playing
    playerRef.current.play().catch(() => {
      // Play prevented by browser
      setIsPlaying(false);
    });

    // Dismiss resume prompt
    setShowResumePrompt(false);
  }, []);

  // Dismiss resume prompt
  const dismissResumePrompt = useCallback(() => {
    setShowResumePrompt(false);
  }, []);

  // Create video props object
  const videoProps: VideoPlayerProps = {
    ref: playerRef,
    onPlay: handlePlay,
    onPause: handlePause,
    onTimeUpdate: handleTimeUpdate,
    onEnded: handleEnded,
    onSeeked: handleSeeked,
    onLoadedMetadata: handleLoadedMetadata,
  };

  // Create resume options object
  const resumeOptions: VideoResumeOptions = {
    showResumePrompt,
    lastPosition,
    handleResumeFromPosition,
    handleRestartVideo,
    dismissResumePrompt,
  };

  // Get current state
  const getCurrentState = useCallback(() => {
    if (!playerRef.current) {
      return {
        currentTime: lastPosition,
        duration,
        segmentsState: segmentsTrackerRef.current.getState(),
      };
    }

    const currentTime = playerRef.current.currentTime;
    const videoDuration = playerRef.current.duration || duration;
    const segmentsState = segmentsTrackerRef.current.getState();

    return {
      currentTime,
      duration: videoDuration,
      segmentsState,
    };
  }, [duration, lastPosition]);

  return {
    playerRef,
    isPlaying,
    progress,
    isCompleted,
    lastPosition,
    duration,
    videoProps,
    resumeOptions,
    getCurrentState,
    handleEnded,
  };
}
