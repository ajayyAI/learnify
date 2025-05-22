'use client';

import { ContentType } from '@learnify/types';
import { useCallback, useEffect, useState } from 'react';
import type { ContentProgressOptions, ProgressTrackingResult } from '../types';
import { useDocumentTracking } from './use-document-tracking';
import { useProgressCore } from './use-progress-core';
import { useVideoTracking } from './use-video-tracking';

/**
 * Main hook for progress tracking
 * Combines core progress management with content-specific tracking
 */
export function useProgressTracking({
  courseId,
  lessonId,
  contentType,
  isEnrolled = false,
  autoStart = false,
  onComplete,
}: ContentProgressOptions): ProgressTrackingResult {
  // Get progress core functionality
  const progressCore = useProgressCore({
    syncEnabled: true,
    isEnrolled,
  });

  // Get current progress data from store
  const currentProgressData = progressCore.getProgressData(lessonId);

  // Local state for progress and completion
  const [progress, setProgress] = useState(
    currentProgressData?.progressPercentage ?? 0
  );
  const [isCompleted, setIsCompleted] = useState(
    currentProgressData?.isCompleted ?? false
  );

  // We'll let the specialized hooks handle content type checking

  // Handle completion with optimistic updates and backend sync
  const handleComplete = useCallback(() => {
    // Mark as complete
    progressCore.markComplete(courseId, lessonId, contentType);

    // Update local state immediately for better UI responsiveness
    setIsCompleted(true);
    setProgress(100);

    // Call completion callback if provided
    if (onComplete) {
      onComplete();
    }
  }, [progressCore, courseId, lessonId, contentType, onComplete]);

  // Video-specific progress tracking
  const videoTracking = useVideoTracking({
    courseId,
    lessonId,
    initialProgress: currentProgressData,
    onProgressUpdate: (progressPercentage, currentTime) => {
      // Update progress in core and local state
      progressCore.updateProgress(courseId, lessonId, ContentType.VIDEO, {
        progressPercentage,
        lastPositionSeconds: Math.round(currentTime),
        timeSpentSeconds: Math.round(currentTime),
      });

      setProgress(progressPercentage);
    },
    onComplete: handleComplete,
    autoStart,
  });

  // Document-specific progress tracking
  const documentTracking = useDocumentTracking({
    initialProgress: currentProgressData,
    onProgressUpdate: (progressPercentage) => {
      // Update progress in core and local state
      progressCore.updateProgress(courseId, lessonId, ContentType.DOCUMENT, {
        progressPercentage,
      });

      setProgress(progressPercentage);
    },
    onComplete: handleComplete,
  });

  // Update progress function
  const updateProgress = useCallback(
    (progressPercentage: number) => {
      // Update progress in core
      progressCore.updateProgress(courseId, lessonId, contentType, {
        progressPercentage,
      });

      // Update local state immediately for better UI responsiveness
      setProgress(progressPercentage);

      // If progress is 100%, mark as completed
      if (progressPercentage >= 100 && !isCompleted) {
        setIsCompleted(true);
      }
    },
    [progressCore, courseId, lessonId, contentType, isCompleted]
  );

  // Mark as complete function
  const markComplete = useCallback(() => {
    if (contentType === ContentType.VIDEO) {
      videoTracking.handleEnded();
    } else {
      documentTracking.markAsComplete();
    }
  }, [contentType, videoTracking, documentTracking]);

  // Mark as incomplete function
  const markIncomplete = useCallback(() => {
    progressCore.markIncomplete(courseId, lessonId, contentType);

    // Update local state immediately for better UI responsiveness
    setIsCompleted(false);
    setProgress(0);
  }, [progressCore, courseId, lessonId, contentType]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      progressCore.processQueue();
      progressCore.cleanup();
    };
  }, [progressCore]);

  // Track previous lesson ID to detect changes
  const previousLessonId = useRef(lessonId);

  // Initialize from store when lesson changes
  useEffect(() => {
    // Skip initialization during rapid navigation
    const isLessonChanged = previousLessonId.current !== lessonId;
    previousLessonId.current = lessonId;

    // Add a small delay to prevent rapid initialization during navigation
    const initTimer = setTimeout(
      () => {
        // Get current progress from store
        const currentProgress = progressCore.getProgressData(lessonId);

        // Update local state based on stored progress
        if (currentProgress) {
          setProgress(currentProgress.progressPercentage || 0);
          setIsCompleted(currentProgress.isCompleted || false);

          // If marked as completed, update the content-specific progress
          if (currentProgress.isCompleted) {
            if (contentType === ContentType.VIDEO) {
              videoTracking.handleEnded();
            } else {
              documentTracking.markAsComplete();
            }
          }
        }
      },
      isLessonChanged ? 300 : 0
    ); // Add delay only when lesson changes

    return () => clearTimeout(initTimer);
  }, [lessonId, contentType, progressCore, videoTracking, documentTracking]);

  return {
    progress,
    isCompleted,
    videoProps: videoTracking.videoProps,
    documentProps: documentTracking.documentProps,
    resumeOptions: videoTracking.resumeOptions,
    updateProgress,
    markComplete,
    // Alias for backward compatibility
    markAsComplete: markComplete,
    markIncomplete,
  };
}

// Add missing useRef import
import { useRef } from 'react';
