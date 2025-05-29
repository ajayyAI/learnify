'use client';

import type { VideoPlayerHandle } from '@/components/global/video-player';
import { ContentType } from '@learnify/types';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { VIDEO_SEGMENT_SIZE_SECONDS } from '../constants';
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

export interface UseVideoTrackingOptions {
  readonly initialProgress?: ProgressData | null;
  readonly lessonId?: string;
  readonly onProgressUpdate?: (
    progressPercentage: number,
    currentTime: number,
    duration: number,
    watchedSeconds: number,
    timeSpentMs: number,
    segmentsState: WatchedSegmentsState
  ) => void;
  readonly onPlay?: () => void;
  readonly onPause?: () => void;
  readonly autoStart?: boolean;
  readonly segmentSizeSeconds?: number;
}

export function useVideoTracking({
  initialProgress,
  onProgressUpdate,
  onPlay,
  onPause,
  autoStart = false,
  segmentSizeSeconds,
}: UseVideoTrackingOptions) {
  const playerRef = useRef<VideoPlayerHandle>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [lastPosition, setLastPosition] = useState(0);
  const [showResumePrompt, setShowResumePrompt] = useState(false);
  const [timeSpentMs, setTimeSpentMs] = useState(0); // Track time spent in milliseconds

  const segmentsTrackerRef = useRef(
    new SegmentsTracker(segmentSizeSeconds ?? VIDEO_SEGMENT_SIZE_SECONDS)
  );

  const onProgressUpdateRef = useRef(onProgressUpdate);
  const onPlayRef = useRef(onPlay);
  const onPauseRef = useRef(onPause);
  const lastUpdateTimeRef = useRef(Date.now());
  const timeSpentIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    onProgressUpdateRef.current = onProgressUpdate;
    onPlayRef.current = onPlay;
    onPauseRef.current = onPause;
  }, [onProgressUpdate, onPlay, onPause]);

  // Load initial progress
  useEffect(() => {
    if (!initialProgress || initialProgress.contentType !== ContentType.VIDEO)
      return;

    const videoProgress = initialProgress as VideoProgressData;

    setProgress(videoProgress.progressPercentage);
    setDuration(videoProgress.duration);
    setLastPosition(videoProgress.lastPosition);
    setTimeSpentMs(videoProgress.timeSpentMs ?? 0);

    if (videoProgress.lastPosition > 10 && videoProgress.duration > 0) {
      const pct = videoProgress.lastPosition / videoProgress.duration;
      if (pct < 0.1) {
        setShowResumePrompt(true);
      }
    }

    if (videoProgress.watchedSegments && videoProgress.duration > 0) {
      segmentsTrackerRef.current.initialize(videoProgress.duration);
      segmentsTrackerRef.current.importState(videoProgress.watchedSegments);
    } else if (!videoProgress.watchedSegments) {
      segmentsTrackerRef.current.reset();
    }
  }, [initialProgress]);

  /* ─────────────────────────────────────────────── Time Spent Tracking */
  useEffect(() => {
    if (isPlaying) {
      timeSpentIntervalRef.current = setInterval(() => {
        setTimeSpentMs((prev) => prev + 1000); // Add 1 second
      }, 1000);
    } else if (timeSpentIntervalRef.current) {
      clearInterval(timeSpentIntervalRef.current);
      timeSpentIntervalRef.current = null;
    }

    return () => {
      if (timeSpentIntervalRef.current) {
        clearInterval(timeSpentIntervalRef.current);
        timeSpentIntervalRef.current = null;
      }
    };
  }, [isPlaying]);

  const fireProgressCallback = useCallback(
    (
      pct: number,
      currentTime: number,
      effectiveDuration: number,
      watchedTime: number
    ) => {
      const now = Date.now();
      // Throttle updates to avoid excessive callbacks
      if (now - lastUpdateTimeRef.current >= THROTTLE_MS) {
        lastUpdateTimeRef.current = now;
        if (onProgressUpdateRef.current) {
          const segmentsState = segmentsTrackerRef.current.getState();
          onProgressUpdateRef.current(
            pct,
            currentTime,
            effectiveDuration,
            watchedTime,
            timeSpentMs,
            segmentsState
          );
        }
      }
    },
    [timeSpentMs]
  );

  /* ─────────────────────────────────────────────── Video Event Handlers */
  const handlePlay = useStableCallback(() => {
    setIsPlaying(true);
    onPlayRef.current?.();
  });

  const handlePause = useStableCallback(() => {
    setIsPlaying(false);
    onPauseRef.current?.();
  });

  const handleTimeUpdate = useStableCallback(
    (currentTime: number, videoDuration: number) => {
      if (!playerRef.current || videoDuration <= 0) return;

      // Update segments tracker
      segmentsTrackerRef.current.update(currentTime, isPlaying);

      // Calculate progress percentage
      const segState = segmentsTrackerRef.current.getState();
      const watchedTime = segState.watchedSegments * segState.segmentSize;
      const pct = (watchedTime / videoDuration) * 100;
      const rounded = Math.floor(pct);
      setProgress((prev) => (prev !== rounded ? rounded : prev));

      // Update last position
      setLastPosition(currentTime);

      fireProgressCallback(rounded, currentTime, videoDuration, watchedTime);
    }
  );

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
    setProgress(0);
  });

  /* ─────────────────────────────────────────────── memoised props objects */
  const handleEnded = useStableCallback(() => {
    // Mark all segments as watched when video ends
    if (!playerRef.current) return;

    setIsPlaying(false);

    const dur = playerRef.current.getDuration();
    if (dur <= 0) return;

    // Mark all segments as watched
    segmentsTrackerRef.current.initialize(dur);
    for (let i = 0; i < Math.ceil(dur / VIDEO_SEGMENT_SIZE_SECONDS); i++) {
      segmentsTrackerRef.current.update(i * VIDEO_SEGMENT_SIZE_SECONDS, true);
    }

    // Update progress to 100%
    setProgress(100);
    setLastPosition(dur);

    // Fire progress update with 100%
    const segState = segmentsTrackerRef.current.getState();
    const watchedTime = segState.watchedSegments * segState.segmentSize;

    fireProgressCallback(100, dur, dur, watchedTime);
  });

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

  const getWatchedSegmentsStateStable = useStableCallback(
    () => segmentsTrackerRef.current.getState() as WatchedSegmentsState
  );

  return {
    playerRef,
    isPlaying,
    progress,
    lastPosition,
    duration,
    videoProps,
    resumeOptions,
    getCurrentState,
    handleEnded,
    getWatchedSegmentsState: getWatchedSegmentsStateStable,
    resetVideoSegments,
  } as const;
}
