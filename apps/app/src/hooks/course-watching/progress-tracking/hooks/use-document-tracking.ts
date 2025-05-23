'use client';

import { ContentType } from '@learnify/types';
import { useCallback, useEffect, useRef, useState } from 'react';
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
  readonly onProgressUpdate?: (progressPercentage: number) => void;
  readonly onComplete?: () => void;
  readonly enabled?: boolean;
}

/**
 * Hook for tracking document progress
 * Uses a simplified approach with auto-completion after a set time
 */
export function useDocumentTracking({
  initialProgress,
  onProgressUpdate,
  onComplete,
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
  const [isCompleted, setIsCompleted] = useState(
    documentProgress?.isCompleted ?? false
  );

  // Auto-completion timer
  const autoCompleteTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Store callback refs to avoid dependency changes
  const onProgressUpdateRef = useRef(onProgressUpdate);
  const onCompleteRef = useRef(onComplete);

  // Update callback refs when they change
  useEffect(() => {
    onProgressUpdateRef.current = onProgressUpdate;
    onCompleteRef.current = onComplete;
  }, [onProgressUpdate, onComplete]);

  // Function to mark document as complete
  const markAsComplete = useCallback(() => {
    // Prevent duplicate completion calls
    if (isCompleted) return;

    // Mark as completed locally
    setIsCompleted(true);
    setProgress(100);

    // Call completion callback
    if (onCompleteRef.current) {
      onCompleteRef.current();
    }
  }, [isCompleted]);

  // Set up auto-completion timer only once when component mounts
  useEffect(() => {
    // Only set timer if enabled and not already completed
    if (enabled && !isCompleted && !autoCompleteTimerRef.current) {
      // Set timer for auto-completion
      autoCompleteTimerRef.current = setTimeout(() => {
        markAsComplete();
      }, DOCUMENT_AUTO_COMPLETE_MS);
    }

    return () => {
      // Clean up timer on unmount
      if (autoCompleteTimerRef.current) {
        clearTimeout(autoCompleteTimerRef.current);
        autoCompleteTimerRef.current = null;
      }
    };
  }, [isCompleted, markAsComplete, enabled]);

  // Update progress (for external updates)
  const updateProgress = useCallback(
    (newProgress: number) => {
      setProgress(newProgress);

      // Call progress update callback
      if (onProgressUpdateRef.current) {
        onProgressUpdateRef.current(newProgress);
      }

      // If progress reaches 100%, mark as complete
      if (newProgress >= 100 && !isCompleted) {
        markAsComplete();
      }
    },
    [isCompleted, markAsComplete]
  );

  // Dummy handlers for scroll and visibility - kept for API compatibility
  const handleScroll = useCallback(() => {
    // No-op - we don't track scroll position anymore
  }, []);

  const handleVisibilityChange = useCallback((_visible: boolean) => {
    // No-op - we don't track visibility anymore
  }, []);

  // Create document props object
  const documentProps: DocumentViewerProps = {
    ref: containerRef,
    onScroll: handleScroll,
    onVisibilityChange: handleVisibilityChange,
    markAsComplete,
  };

  return {
    containerRef,
    progress,
    isCompleted,
    documentProps,
    updateProgress,
    markAsComplete,
  };
}
