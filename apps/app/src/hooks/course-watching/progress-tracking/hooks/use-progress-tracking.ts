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

const LESSON_CHANGE_DEBOUNCE_MS = 300; // Debounce for lesson changes

export function useProgressTracking({
  courseId,
  lessonId,
  contentType,
  isEnrolled = false,
  autoStart = false,
}: ContentProgressOptions): ProgressTrackingResult {
  /* ──────────────────────────────────── core & initial state */
  const progressCore = useProgressCore({ isEnrolled });
  const { updateProgress: storeUpdateProgressOptimistic, getProgress } =
    useProgressStore();
  const initialProgressDataFromStore = getProgress(lessonId);

  const [progress, setProgress] = useState(
    initialProgressDataFromStore?.progressPercentage ?? 0
  );

  const lastCoreWriteRef = useRef(0);
  const lessonIdRef = useRef(lessonId); // Ref to track current lessonId for debouncing

  // Debounce effect for lesson changes to re-initialize state
  useEffect(() => {
    const handler = setTimeout(() => {
      if (lessonIdRef.current !== lessonId) {
        // Lesson has changed, re-fetch initial progress and reset local state
        const newInitialProgress = getProgress(lessonId);
        setProgress(newInitialProgress?.progressPercentage ?? 0);
        lastCoreWriteRef.current = 0; // Reset throttle timer for new lesson
        lessonIdRef.current = lessonId; // Update current lessonId
      }
    }, LESSON_CHANGE_DEBOUNCE_MS);

    return () => clearTimeout(handler);
  }, [lessonId, getProgress]);

  /* ──────────────────────────────────── video / doc tracking */

  const videoTracking = useVideoTracking({
    initialProgress: initialProgressDataFromStore,
    lessonId: lessonId,
    onProgressUpdate: (
      pct: number,
      currentTime: number,
      duration: number,
      _watchedSeconds: number,
      timeSpentMs: number,
      segmentsState: WatchedSegmentsState
    ) => {
      // Only skip updates if content is already completed locally AND the progress is less than current
      // This ensures we respect both API and local completion status
      const isAlreadyCompleted =
        initialProgressDataFromStore?.isCompleted ||
        (initialProgressDataFromStore?.progressPercentage || 0) >= 100;

      // Allow updates if:
      // 1. Content is not completed yet
      // 2. New progress is 100% (to ensure completion is recorded)
      // 3. New progress is higher than current (to ensure progress advances)
      const shouldUpdate =
        !isAlreadyCompleted ||
        pct >= 100 ||
        pct > (initialProgressDataFromStore?.progressPercentage || 0);

      if (!shouldUpdate) {
        return;
      }

      const clampedPct = Math.min(Math.max(0, pct), 100); // Ensure 0-100 range

      // Update local state
      setProgress(clampedPct);

      // Update store and API
      progressCore.updateProgress(courseId, lessonId, contentType, {
        progressPercentage: clampedPct,
        lastPositionSeconds: currentTime,
        durationSeconds: duration,
      });

      // Optimistically update local store
      storeUpdateProgressOptimistic(lessonId, {
        progressPercentage: clampedPct,
        isCompleted: clampedPct >= 100,
        lastPosition: currentTime,
        duration,
        watchedSegments: segmentsState,
        timeSpentMs,
      });

      lastCoreWriteRef.current = Date.now();
    },
    autoStart,
  });

  const documentTracking = useDocumentTracking({
    initialProgress: initialProgressDataFromStore,
    onProgressUpdate: (pct, duration) => {
      // Only skip updates if content is already completed locally AND the progress is less than current
      // This ensures we respect both API and local completion status
      const isAlreadyCompleted =
        initialProgressDataFromStore?.isCompleted ||
        (initialProgressDataFromStore?.progressPercentage || 0) >= 100;

      // Allow updates if:
      // 1. Content is not completed yet
      // 2. New progress is 100% (to ensure completion is recorded)
      // 3. New progress is higher than current (to ensure progress advances)
      const shouldUpdate =
        !isAlreadyCompleted ||
        pct >= 100 ||
        pct > (initialProgressDataFromStore?.progressPercentage || 0);

      if (!shouldUpdate) {
        return;
      }

      const clampedPct = Math.min(Math.max(0, pct), 100); // Ensure 0-100 range

      // Update local state
      setProgress(clampedPct);

      // Update store and API
      progressCore.updateProgress(courseId, lessonId, contentType, {
        progressPercentage: clampedPct,
        lastPositionSeconds: 0, // Documents don't have a position
        durationSeconds: duration,
      });

      // Optimistically update local store
      storeUpdateProgressOptimistic(lessonId, {
        progressPercentage: clampedPct,
        isCompleted: clampedPct >= 100,
      });

      lastCoreWriteRef.current = Date.now();
    },
    enabled: contentType === ContentType.DOCUMENT,
  });

  /* ──────────────────────────────────── direct manipulation functions */
  const updateCurrentProgress = useCallback(
    (pct: number) => {
      const pctInt = Math.floor(pct);

      // Only skip updates if content is already completed locally AND the progress is less than current
      // This ensures we respect both API and local completion status
      const isAlreadyCompleted =
        initialProgressDataFromStore?.isCompleted ||
        (initialProgressDataFromStore?.progressPercentage || 0) >= 100;

      // Allow updates if:
      // 1. Content is not completed yet
      // 2. New progress is 100% (to ensure completion is recorded)
      // 3. New progress is higher than current (to ensure progress advances)
      const shouldUpdate =
        !isAlreadyCompleted ||
        pctInt >= 100 ||
        pctInt > (initialProgressDataFromStore?.progressPercentage || 0);

      if (!shouldUpdate) {
        return;
      }

      const clampedPct = Math.min(Math.max(0, pctInt), 100); // Ensure 0-100 range

      if (contentType === ContentType.VIDEO) {
        const { currentTime, duration } = videoTracking.getCurrentState();
        progressCore.updateProgress(courseId, lessonId, contentType, {
          progressPercentage: clampedPct,
          lastPositionSeconds: currentTime,
          durationSeconds: duration,
        });

        // Optimistically update local store with isCompleted flag
        storeUpdateProgressOptimistic(lessonId, {
          progressPercentage: clampedPct,
          isCompleted: clampedPct >= 100,
          lastPosition: currentTime,
          duration,
        });
      } else {
        // For documents, use a fixed duration
        progressCore.updateProgress(courseId, lessonId, contentType, {
          progressPercentage: clampedPct,
          lastPositionSeconds: 0,
          durationSeconds: 10, // Fixed duration for documents
        });

        // Optimistically update local store with isCompleted flag
        storeUpdateProgressOptimistic(lessonId, {
          progressPercentage: clampedPct,
          isCompleted: clampedPct >= 100,
        });
      }

      setProgress(clampedPct);
    },
    [
      progressCore,
      storeUpdateProgressOptimistic,
      courseId,
      lessonId,
      contentType,
      videoTracking,
      initialProgressDataFromStore?.isCompleted,
      initialProgressDataFromStore?.progressPercentage,
    ]
  );

  /* ──────────────────────────────────── return */
  return {
    progress,
    videoProps: videoTracking.videoProps,
    documentProps: documentTracking.documentProps,
    resumeOptions: videoTracking.resumeOptions,
    updateProgress: updateCurrentProgress,
  };
}
