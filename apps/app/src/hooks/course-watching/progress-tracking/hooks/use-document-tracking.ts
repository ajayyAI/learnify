'use client';

import { ContentType } from '@learnify/types';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DOCUMENT_AUTO_COMPLETE_MS } from '../constants';
import type {
  DocumentProgressData,
  DocumentViewerProps,
  ProgressData,
} from '../types';

/**
 * Options for the useDocumentTracking hook
 */
export interface DocumentTrackingOptions {
  readonly initialProgress?: ProgressData | undefined;
  readonly onProgressUpdate?: (
    progressPercentage: number,
    durationSeconds: number
  ) => void;
  readonly enabled?: boolean;
}

/**
 * Hook for tracking document progress
 * Uses a simplified approach with auto-completion after a set time
 */
export function useDocumentTracking({
  initialProgress,
  onProgressUpdate,
  enabled = false,
}: DocumentTrackingOptions = {}) {
  // Container reference
  const containerRef = useRef<HTMLDivElement>(null);

  // Ensure we're working with document progress data
  const isDocumentProgress =
    initialProgress && initialProgress.contentType === ContentType.DOCUMENT;

  const documentProgress = isDocumentProgress
    ? (initialProgress as DocumentProgressData)
    : undefined;

  // State
  const [progress, setProgress] = useState(
    documentProgress?.progressPercentage ?? 0
  );

  // Auto-completion timer
  const autoCompleteTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Store callback refs to avoid dependency changes
  const onProgressUpdateRef = useRef(onProgressUpdate);

  // Update callback refs when they change
  useEffect(() => {
    onProgressUpdateRef.current = onProgressUpdate;
  }, [onProgressUpdate]);

  // Function to update progress to 100%
  const updateProgressToComplete = useCallback(() => {
    setProgress(100);

    // Call progress update callback with 100%
    if (onProgressUpdateRef.current) {
      // Use a fixed duration for documents (10 seconds)
      onProgressUpdateRef.current(100, 10);
    }
  }, []);

  // Set up auto-completion timer only once when component mounts
  useEffect(() => {
    // Only set timer if enabled and document is not already completed
    const isAlreadyCompleted = documentProgress?.isCompleted || progress >= 100;

    if (enabled && !autoCompleteTimerRef.current && !isAlreadyCompleted) {
      // Set timer for auto-completion
      autoCompleteTimerRef.current = setTimeout(() => {
        updateProgressToComplete();
      }, DOCUMENT_AUTO_COMPLETE_MS);
    }

    return () => {
      // Clean up timer on unmount
      if (autoCompleteTimerRef.current) {
        clearTimeout(autoCompleteTimerRef.current);
        autoCompleteTimerRef.current = null;
      }
    };
  }, [
    updateProgressToComplete,
    enabled,
    documentProgress?.isCompleted,
    progress,
  ]);

  // Update progress (for external updates)
  const updateProgress = useCallback((newProgress: number) => {
    setProgress(newProgress);

    // Call progress update callback
    if (onProgressUpdateRef.current) {
      // Use a fixed duration for documents (10 seconds)
      onProgressUpdateRef.current(newProgress, 10);
    }
  }, []);

  // Dummy handlers for scroll and visibility - kept for API compatibility
  const handleScroll = useCallback(() => {
    // No-op - we don't track scroll position anymore
  }, []);

  const handleVisibilityChange = useCallback((_visible: boolean) => {
    // No-op - we don't track visibility anymore
  }, []);

  // Create document props object
  const documentProps: DocumentViewerProps = useMemo(
    () => ({
      ref: containerRef,
      onScroll: handleScroll,
      onVisibilityChange: handleVisibilityChange,
    }),
    [handleScroll, handleVisibilityChange]
  );

  return {
    containerRef,
    progress,
    documentProps,
    updateProgress,
    updateProgressToComplete,
  };
}
