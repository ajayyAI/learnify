'use client';

import { ContentType } from '@learnify/types';
import { useCallback, useRef, useState } from 'react';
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
  const { updateProgress: storeUpdate } = useProgressStore();
  const currentProgressData = progressCore.getProgressData(lessonId);

  const [progress, setProgress] = useState(
    currentProgressData?.progressPercentage ?? 0
  );
  const [isCompleted, setIsCompleted] = useState(
    currentProgressData?.isCompleted ?? false
  );

  const lastCoreWriteRef = useRef(0);

  /* ──────────────────────────────────── completion handler */
  const handleComplete = useCallback(() => {
    progressCore.markComplete(courseId, lessonId, contentType);
    setIsCompleted(true);
    setProgress(100);
    onComplete?.();
  }, [progressCore, courseId, lessonId, contentType, onComplete]);

  /* ──────────────────────────────────── video / doc tracking */

  const videoTracking = useVideoTracking({
    initialProgress: currentProgressData,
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
        });

        storeUpdate(lessonId, {
          contentType: ContentType.VIDEO,
          progressPercentage: pctInt,
          lastPosition: Math.round(currentTime),
          duration: Math.round(duration),
          watchedSegments: segmentsState,
          timeSpentMs,
        });

        lastCoreWriteRef.current = now;
      }

      if (pctInt !== progress) setProgress(pctInt);
    },
    onComplete: handleComplete,
    autoStart,
  });

  const documentTracking = useDocumentTracking({
    initialProgress: currentProgressData,
    onProgressUpdate: (pct) => {
      const now = Date.now();
      const pctInt = Math.floor(pct);
      if (
        now - lastCoreWriteRef.current >= STORE_WRITE_THROTTLE_MS ||
        pctInt !== Math.floor(progress)
      ) {
        progressCore.updateProgress(courseId, lessonId, ContentType.DOCUMENT, {
          progressPercentage: pctInt,
        });
        storeUpdate(lessonId, {
          contentType: ContentType.DOCUMENT,
          progressPercentage: pctInt,
        });
        lastCoreWriteRef.current = now;
      }
      if (pctInt !== progress) setProgress(pctInt);
    },
    onComplete: handleComplete,
    enabled: contentType === ContentType.DOCUMENT,
  });

  /* ──────────────────────────────────── helpers */
  const updateProgress = useCallback(
    (pct: number) => {
      const pctInt = Math.floor(pct);
      progressCore.updateProgress(courseId, lessonId, contentType, {
        progressPercentage: pctInt,
      });
      setProgress(pctInt);
      if (pctInt >= 100 && !isCompleted) setIsCompleted(true);
    },
    [progressCore, courseId, lessonId, contentType, isCompleted]
  );

  const markComplete = useCallback(() => {
    if (contentType === ContentType.VIDEO) {
      videoTracking.handleEnded();
    } else {
      documentTracking.markAsComplete();
    }
  }, [contentType, videoTracking, documentTracking]);

  /* ──────────────────────────────────── return */
  return {
    progress,
    isCompleted,
    videoProps: videoTracking.videoProps,
    documentProps: documentTracking.documentProps,
    resumeOptions: videoTracking.resumeOptions,
    updateProgress,
    markComplete,
    markAsComplete: markComplete,
    markIncomplete: () => {
      progressCore.markIncomplete(courseId, lessonId, contentType);
      setIsCompleted(false);
      setProgress(0);
    },
  };
}
