'use client';

import type { VideoPlayerHandle } from '@/components/global/video-player';
import { ContentType } from '@learnify/types';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PROGRESS_THRESHOLD, VIDEO_SEGMENT_SIZE_SECONDS } from '../constants';
import type {
  ProgressData,
  VideoPlayerProps,
  VideoProgressData,
  VideoResumeOptions,
  WatchedSegmentsState,
} from '../types';
import { SegmentsTracker } from '../utils/segments-tracker';

// biome-ignore lint/suspicious/noExplicitAny: <explanation>
function useStableCallback<T extends (...args: any[]) => any>(fn: T): T {
  const fnRef = useRef(fn);
  fnRef.current = fn;
  return useCallback(((...args) => fnRef.current(...args)) as T, []);
}

const THROTTLE_MS = 5000; // mirrors ProgressApi throttle
const NEAR_COMPLETION_PROGRESS_THRESHOLD = 95;

export interface UseVideoTrackingOptions {
  readonly initialProgress?: ProgressData | null;
  readonly onProgressUpdate?: (
    progressPercentage: number,
    currentTime: number,
    duration: number,
    watchedSeconds: number,
    timeSpentMs: number,
    segmentsState: WatchedSegmentsState
  ) => void;
  readonly onComplete?: () => void;
  readonly onPlay?: () => void;
  readonly onPause?: () => void;
  readonly autoStart?: boolean;
  readonly segmentSizeSeconds?: number;
}

export function useVideoTracking({
  initialProgress,
  onProgressUpdate,
  onComplete,
  onPlay,
  onPause,
  autoStart = false,
  segmentSizeSeconds,
}: UseVideoTrackingOptions) {
  const playerRef = useRef<VideoPlayerHandle>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [duration, setDuration] = useState(0);
  const [lastPosition, setLastPosition] = useState(0);
  const [showResumePrompt, setShowResumePrompt] = useState(false);
  const [timeSpentMs, setTimeSpentMs] = useState(0); // Track time spent in milliseconds

  const segmentsTrackerRef = useRef(
    new SegmentsTracker(segmentSizeSeconds ?? VIDEO_SEGMENT_SIZE_SECONDS)
  );

  const onProgressUpdateRef = useRef(onProgressUpdate);
  const onCompleteRef = useRef(onComplete);
  const onPlayRef = useRef(onPlay);
  const onPauseRef = useRef(onPause);
  const lastUpdateTimeRef = useRef(Date.now());
  const timeSpentIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    onProgressUpdateRef.current = onProgressUpdate;
    onCompleteRef.current = onComplete;
    onPlayRef.current = onPlay;
    onPauseRef.current = onPause;
  }, [onProgressUpdate, onComplete, onPlay, onPause]);

  // Load initial progress
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  useEffect(() => {
    if (!initialProgress || initialProgress.contentType !== ContentType.VIDEO)
      return;

    const videoProgress = initialProgress as VideoProgressData;

    setProgress(videoProgress.progressPercentage);
    setIsCompleted(videoProgress.isCompleted);
    setDuration(videoProgress.duration);
    setLastPosition(videoProgress.lastPosition);
    setTimeSpentMs(videoProgress.timeSpentMs ?? 0);

    if (videoProgress.lastPosition > 10 && videoProgress.duration > 0) {
      const pct = videoProgress.lastPosition / videoProgress.duration;
      if (pct < PROGRESS_THRESHOLD) {
        setShowResumePrompt(true);
      }
    }

    if (videoProgress.watchedSegments && videoProgress.duration > 0) {
      segmentsTrackerRef.current.initialize(videoProgress.duration);
      segmentsTrackerRef.current.importState(videoProgress.watchedSegments);
    } else if (
      videoProgress.isCompleted === false ||
      !videoProgress.watchedSegments
    ) {
      segmentsTrackerRef.current.reset();
    }
  }, [initialProgress]);

  /* ─────────────────────────────────────────────── Time Spent Tracking */
  useEffect(() => {
    if (isPlaying) {
      timeSpentIntervalRef.current = setInterval(() => {
        setTimeSpentMs((prev) => prev + 1000);
      }, 1000);
    } else if (timeSpentIntervalRef.current) {
      clearInterval(timeSpentIntervalRef.current);
      timeSpentIntervalRef.current = null;
    }
    return () => {
      if (timeSpentIntervalRef.current) {
        clearInterval(timeSpentIntervalRef.current);
      }
    };
  }, [isPlaying]);

  const fireProgressCallback = (
    pct: number,
    currentTime: number,
    effectiveDuration: number,
    watchedTime: number
  ) => {
    onProgressUpdateRef.current?.(
      pct,
      currentTime,
      effectiveDuration,
      watchedTime,
      timeSpentMs,
      segmentsTrackerRef.current.getState() // <- pass segments
    );
  };

  /* ─────────────────────────────────────────────── Video Event Handlers */
  const handlePlay = useStableCallback(() => {
    setIsPlaying(true);
    // If resuming from a completed state, mark as not completed
    if (isCompleted && progress < 100) {
      setIsCompleted(false);
    }
    onPlayRef.current?.();
  });

  const handlePause = useStableCallback(() => {
    setIsPlaying(false);
    // Trigger progress update on pause to save the exact last position and watched segments
    if (playerRef.current) {
      const currentTime = playerRef.current.getCurrentTime();
      const effectiveDuration = playerRef.current.getDuration() || duration;
      if (!effectiveDuration) return; // Avoid division by zero

      segmentsTrackerRef.current.update(currentTime, false); // Update segments, not playing
      const segState = segmentsTrackerRef.current.getState();
      const watchedTime = segState.watchedSegments * segState.segmentSize;
      const pct = Math.min((watchedTime / effectiveDuration) * 100, 100);
      const rounded = Math.floor(pct);

      fireProgressCallback(
        rounded,
        currentTime,
        effectiveDuration,
        watchedTime
      );

      setLastPosition(currentTime); // Update lastPosition on pause
      setProgress(rounded); // Update progress on pause
    }
    onPauseRef.current?.();
  });

  const handleTimeUpdate = useStableCallback(
    (currentTime: number, currentDuration: number) => {
      if (!isPlaying || !playerRef.current) return;

      const effectiveDuration = currentDuration || duration;
      if (!effectiveDuration) return; // Avoid division by zero or NaN calculations

      segmentsTrackerRef.current.update(currentTime, true); // isPlaying is true here
      const segState = segmentsTrackerRef.current.getState();
      const watchedTime = segState.watchedSegments * segState.segmentSize;

      const pct = Math.min((watchedTime / effectiveDuration) * 100, 100);
      const rounded = Math.floor(pct);
      setProgress((prev) => (prev !== rounded ? rounded : prev));

      if (rounded >= NEAR_COMPLETION_PROGRESS_THRESHOLD && !isCompleted) {
        // If just reached completion threshold via this update, call onComplete
        setIsCompleted(true); // Optimistically set completed
        onCompleteRef.current?.();
        // We still call onProgressUpdateRef below to send this final state
      } else if (rounded < NEAR_COMPLETION_PROGRESS_THRESHOLD && isCompleted) {
        // If progress drops below threshold after being completed, mark as not completed again
        setIsCompleted(false);
      }

      // Throttle updates to every THROTTLE_MS
      const now = Date.now();
      if (now - lastUpdateTimeRef.current < THROTTLE_MS) return;
      lastUpdateTimeRef.current = now;

      fireProgressCallback(
        rounded,
        currentTime,
        effectiveDuration,
        watchedTime
      );
    }
  );

  const handleEnded = useStableCallback(() => {
    setIsPlaying(false);
    if (!playerRef.current) return;

    const dur = playerRef.current.getDuration();
    segmentsTrackerRef.current.update(dur, false); // Ensure last segment is marked

    const segState: WatchedSegmentsState =
      segmentsTrackerRef.current.getState();
    const watchedTime = segState.watchedSegments * segState.segmentSize;

    setIsCompleted(true);
    setProgress(100);
    setLastPosition(dur);
    lastUpdateTimeRef.current = Date.now();

    fireProgressCallback(
      100,
      playerRef.current.getCurrentTime(),
      dur,
      watchedTime
    );
    onCompleteRef.current?.();
  });

  const handleSeeked = useStableCallback(() => {
    if (!playerRef.current) return;
    const t = playerRef.current.getCurrentTime();
    // Update segments tracker on seek, respecting current play state for marking
    segmentsTrackerRef.current.update(t, isPlaying); // Use local isPlaying state
    setLastPosition(t);
    // Trigger a progress update immediately after seek to reflect the new position and segment state
    const segState = segmentsTrackerRef.current.getState();
    const watchedTime = segState.watchedSegments * segState.segmentSize;
    const effectiveDuration = playerRef.current?.getDuration() || duration;
    if (!effectiveDuration) return;
    const pct = Math.min((watchedTime / effectiveDuration) * 100, 100);
    const roundedPct = Math.floor(pct);

    fireProgressCallback(roundedPct, t, effectiveDuration, watchedTime);

    // Also update local progress state
    setProgress(roundedPct);
    if (roundedPct >= NEAR_COMPLETION_PROGRESS_THRESHOLD && !isCompleted) {
      setIsCompleted(true);
      onCompleteRef.current?.();
    } else if (roundedPct < NEAR_COMPLETION_PROGRESS_THRESHOLD && isCompleted) {
      setIsCompleted(false);
    }
  });

  const handleLoadedMetadata = useStableCallback(() => {
    const dur = playerRef.current?.getDuration() ?? 0;
    if (!dur) return;

    segmentsTrackerRef.current.initialize(dur);
    setDuration(dur);

    if (autoStart && !showResumePrompt) {
      playerRef.current?.play().catch(() => setIsPlaying(false));
    }
  });

  const handleResumeFromPosition = useStableCallback(() => {
    if (!playerRef.current) return;
    playerRef.current.setCurrentTime(lastPosition);
    playerRef.current.play().catch(() => setIsPlaying(false));
    setShowResumePrompt(false);
  });

  const handleRestartVideo = useStableCallback(() => {
    if (!playerRef.current) return;
    playerRef.current.setCurrentTime(0);
    playerRef.current.play().catch(() => setIsPlaying(false));
    setShowResumePrompt(false);
  });

  const dismissResumePrompt = useStableCallback(() =>
    setShowResumePrompt(false)
  );

  const resetVideoSegments = useStableCallback(() => {
    segmentsTrackerRef.current.reset();
    setIsCompleted(false);
    setProgress(0);
  });

  /* ─────────────────────────────────────────────── memoised props objects */
  const videoProps: VideoPlayerProps = useMemo(
    () => ({
      ref: playerRef,
      onPlay: handlePlay,
      onPause: handlePause,
      onTimeUpdate: handleTimeUpdate,
      onEnded: handleEnded,
      onSeeked: handleSeeked,
      onLoadedMetadata: handleLoadedMetadata,
    }),
    [
      handlePlay,
      handlePause,
      handleTimeUpdate,
      handleEnded,
      handleSeeked,
      handleLoadedMetadata,
    ]
  );

  const resumeOptions: VideoResumeOptions = useMemo(
    () => ({
      showResumePrompt,
      lastPosition,
      handleResumeFromPosition,
      handleRestartVideo,
      dismissResumePrompt,
    }),
    [
      showResumePrompt,
      lastPosition,
      handleResumeFromPosition,
      handleRestartVideo,
      dismissResumePrompt,
    ]
  );

  /* ─────────────────────────────────────────────── helpers */
  const getCurrentState = useStableCallback(() => {
    if (!playerRef.current) {
      return {
        currentTime: lastPosition,
        duration,
        segmentsState: segmentsTrackerRef.current.getState(),
      };
    }
    return {
      currentTime: playerRef.current.getCurrentTime(),
      duration: playerRef.current.getDuration() || duration,
      segmentsState: segmentsTrackerRef.current.getState(),
    };
  });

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
    handleEnded, // for useProgressTracking
    getWatchedSegmentsState: () =>
      segmentsTrackerRef.current.getState() as WatchedSegmentsState, // Expose for store update
    resetVideoSegments, // Expose the reset function
  } as const;
}
