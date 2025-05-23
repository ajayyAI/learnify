'use client';

import { ContentType } from '@learnify/types';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useProgressStore } from '../store';
import type {
  ContentProgressOptions,
  ProgressTrackingResult,
  WatchedSegmentsState,
} from '../types';
import { useDocumentTracking } from './use-document-tracking';
import { useProgressCore } from './use-progress-core';
import { useVideoTracking } from './use-video-tracking';

const STORE_WRITE_THROTTLE_MS = 5000;
const LESSON_CHANGE_DEBOUNCE_MS = 300; // Debounce for lesson changes

export function useProgressTracking({
  courseId,
  lessonId,
  contentType,
  isEnrolled = false,
  autoStart = false,
  onComplete,
}: ContentProgressOptions): ProgressTrackingResult {
  /* ──────────────────────────────────── core & initial state */
  const progressCore = useProgressCore({ syncEnabled: true, isEnrolled });
  const { updateProgress: storeUpdateProgressOptimistic, getProgress } =
    useProgressStore();
  const initialProgressDataFromStore = getProgress(lessonId);

  const [progress, setProgress] = useState(
    initialProgressDataFromStore?.progressPercentage ?? 0
  );
  const [isCompleted, setIsCompleted] = useState(
    initialProgressDataFromStore?.isCompleted ?? false
  );
  const [manualCompletionOverride, setManualCompletionOverride] = useState<
    boolean | null
  >(null);

  const lastCoreWriteRef = useRef(0);
  const lessonIdRef = useRef(lessonId); // Ref to track current lessonId for debouncing

  // Debounce effect for lesson changes to re-initialize state
  useEffect(() => {
    const handler = setTimeout(() => {
      if (lessonIdRef.current !== lessonId) {
        // Lesson has changed, re-fetch initial progress and reset local state
        const newInitialProgress = getProgress(lessonId);
        setProgress(newInitialProgress?.progressPercentage ?? 0);
        setIsCompleted(newInitialProgress?.isCompleted ?? false);
        setManualCompletionOverride(null); // Reset override on lesson change
        lastCoreWriteRef.current = 0; // Reset throttle timer for new lesson
        lessonIdRef.current = lessonId; // Update current lessonId
      }
    }, LESSON_CHANGE_DEBOUNCE_MS);

    return () => clearTimeout(handler);
  }, [lessonId, getProgress]);

  /* ──────────────────────────────────── completion handler */
  const handleComplete = useCallback(() => {
    // If user manually set it to incomplete, automatic completion should not override it.
    if (manualCompletionOverride === false) {
      return;
    }
    // If already marked complete (either manually or previously automatically), do nothing extra.
    // This check might be redundant if manualCompletionOverride is true, but safe to keep.
    if (isCompleted && manualCompletionOverride !== true) {
      // only allow re-complete if manually set to complete
      return;
    }

    progressCore.markComplete(courseId, lessonId, contentType);
    setIsCompleted(true);
    setProgress(100);
    // If it completed naturally, and there was no specific manual override to complete it,
    // reset the override flag. If it was manually set to true, keep it true.
    if (manualCompletionOverride !== true) {
      setManualCompletionOverride(null);
    }
    onComplete?.();
  }, [
    progressCore,
    courseId,
    lessonId,
    contentType,
    onComplete,
    isCompleted,
    manualCompletionOverride,
  ]);

  /* ──────────────────────────────────── video / doc tracking */

  const videoTracking = useVideoTracking({
    initialProgress: initialProgressDataFromStore,
    lessonId: lessonId, // Pass lessonId to useVideoTracking
    onProgressUpdate: (
      pct: number,
      currentTime: number,
      duration: number,
      watchedSeconds: number,
      timeSpentMs: number,
      segmentsState: WatchedSegmentsState
    ) => {
      /* Throttle writes to both store and API */
      const now = Date.now();
      const pctInt = Math.floor(pct);

      if (
        now - lastCoreWriteRef.current >= STORE_WRITE_THROTTLE_MS ||
        pctInt !== Math.floor(progress)
      ) {
        progressCore.updateProgress(courseId, lessonId, ContentType.VIDEO, {
          progressPercentage: pctInt,
          lastPositionSeconds: Math.round(currentTime),
          watchedSeconds: Math.round(watchedSeconds),
          timeSpentSeconds: Math.round(timeSpentMs / 1000),
          // isCompleted flag is not set here; handled by markComplete/markIncomplete via handleComplete
        });

        // Optimistic update to store with more detailed video data
        storeUpdateProgressOptimistic(lessonId, {
          contentType: ContentType.VIDEO,
          progressPercentage: pctInt,
          lastPosition: Math.round(currentTime),
          duration: Math.round(duration),
          watchedSegments: segmentsState,
          timeSpentMs,
          // isCompleted flag is not set here directly; store relies on explicit actions or 100% progress
        });

        lastCoreWriteRef.current = now;
      }

      if (pctInt !== progress) setProgress(pctInt);
      if (pctInt >= 100 && !isCompleted) {
        // setIsCompleted(true); // Let handleComplete manage this through onComplete callback
      } else if (
        pctInt < 100 &&
        isCompleted &&
        manualCompletionOverride !== false
      ) {
        // If progress drops and it was completed (and not manually set to incomplete),
        // allow it to become incomplete again. This might need refinement based on desired UX for partial re-watch.
        // For now, only manual uncheck makes it stay unchecked if progress drops.
        // setIsCompleted(false);
      }
    },
    onComplete: handleComplete,
    autoStart,
  });

  const documentTracking = useDocumentTracking({
    initialProgress: initialProgressDataFromStore,
    onProgressUpdate: (pct) => {
      const now = Date.now();
      const pctInt = Math.floor(pct);
      if (
        now - lastCoreWriteRef.current >= STORE_WRITE_THROTTLE_MS ||
        pctInt !== Math.floor(progress)
      ) {
        progressCore.updateProgress(courseId, lessonId, contentType, {
          progressPercentage: pctInt,
          // isCompleted: pctInt >= 100, // Not set here
        });
        storeUpdateProgressOptimistic(lessonId, {
          progressPercentage: pctInt,
          // isCompleted: pctInt >= 100, // Not set here
        });
        lastCoreWriteRef.current = now;
      }
      if (pctInt !== progress) setProgress(pctInt);
      if (pctInt >= 100 && !isCompleted) {
        // setIsCompleted(true); // Let handleComplete manage this through onComplete callback
      } else if (
        pctInt < 100 &&
        isCompleted &&
        manualCompletionOverride !== false
      ) {
        // If progress drops and it was completed (and not manually set to incomplete),
        // allow it to become incomplete again. This might need refinement based on desired UX for partial re-watch.
        // For now, only manual uncheck makes it stay unchecked if progress drops.
        // setIsCompleted(false);
      }
    },
    onComplete: handleComplete,
    enabled: contentType === ContentType.DOCUMENT,
  });

  /* ──────────────────────────────────── direct manipulation functions */
  const updateCurrentProgress = useCallback(
    (pct: number) => {
      const pctInt = Math.floor(pct);
      progressCore.updateProgress(courseId, lessonId, contentType, {
        progressPercentage: pctInt,
        // isCompleted: pctInt >= 100, // Not set here
      });
      storeUpdateProgressOptimistic(lessonId, {
        progressPercentage: pctInt,
        // isCompleted: pctInt >= 100, // Not set here
      });
      setProgress(pctInt);
      if (pctInt >= 100 && !isCompleted) {
        // setIsCompleted(true); // Let handleComplete manage this through onComplete callback
      } else if (
        pctInt < 100 &&
        isCompleted &&
        manualCompletionOverride !== false
      ) {
        // If progress drops and it was completed (and not manually set to incomplete),
        // allow it to become incomplete again. This might need refinement based on desired UX for partial re-watch.
        // For now, only manual uncheck makes it stay unchecked if progress drops.
        // setIsCompleted(false);
      }
    },
    [
      progressCore,
      storeUpdateProgressOptimistic,
      courseId,
      lessonId,
      contentType,
      isCompleted,
      manualCompletionOverride,
    ]
  );

  const markAsComplete = useCallback(() => {
    // If user manually marks as complete, this takes precedence.
    setManualCompletionOverride(true);

    if (contentType === ContentType.VIDEO) {
      // Ensure segments tracker is also updated to reflect full completion
      // This might involve calling a method on videoTracking to force segments to 100%
      // For now, handleEnded should achieve this by updating segments and calling onComplete.
      videoTracking.handleEnded();
    } else {
      documentTracking.markAsComplete();
    }
    // Explicitly set state here because handleComplete might bail out if isCompleted is already true
    // but we want the manual override to take effect.
    if (!isCompleted) {
      progressCore.markComplete(courseId, lessonId, contentType);
      setIsCompleted(true);
      setProgress(100);
      onComplete?.(); // Call onComplete if it wasn't already completed
    }
  }, [
    contentType,
    videoTracking,
    documentTracking,
    progressCore,
    courseId,
    lessonId,
    onComplete,
    isCompleted,
  ]);

  const markIncomplete = useCallback(() => {
    setManualCompletionOverride(false); // User explicitly set to incomplete

    progressCore.markIncomplete(courseId, lessonId, contentType);
    storeUpdateProgressOptimistic(lessonId, {
      isCompleted: false,
      progressPercentage: 0,
      ...(contentType === ContentType.VIDEO && {
        watchedSegments: null, // Or a reset state for SegmentsTracker
        lastPosition: 0,
      }),
    });

    setIsCompleted(false);
    setProgress(0);

    if (contentType === ContentType.VIDEO) {
      videoTracking.resetVideoSegments(); // Call the reset function from useVideoTracking
    }
  }, [
    progressCore,
    storeUpdateProgressOptimistic,
    courseId,
    lessonId,
    contentType,
    videoTracking,
  ]);

  /* ──────────────────────────────────── return */
  return {
    progress,
    isCompleted,
    videoProps: videoTracking.videoProps,
    documentProps: documentTracking.documentProps,
    resumeOptions: videoTracking.resumeOptions,
    updateProgress: updateCurrentProgress, // Renamed from updateProgress to avoid conflict
    markComplete: markAsComplete, // Renamed from markComplete
    markAsComplete, // Keep both for potential different use cases or clarity
    markIncomplete,
  };
}
