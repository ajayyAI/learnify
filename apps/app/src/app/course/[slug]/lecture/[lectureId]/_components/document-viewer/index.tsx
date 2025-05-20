'use client';

import { useScreenfull } from '@/hooks/fullscreen';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { NavigationOverlay } from '../navigation-overlay';
import type { DocumentViewerProps } from '../types';
import {
  DocumentContainer,
  DocumentContent,
  DocumentControls,
  KeyboardShortcuts,
} from './components';

/**
 * DocumentViewer component for rendering document content with progress tracking
 * Refactored into smaller, more maintainable components with proper memoization
 */
export const DocumentViewer = memo(function DocumentViewer({
  content,
  onPrevious,
  onNext,
  disablePrevious,
  disableNext,
  lessonTitle = '',
  isFullscreen,
  onFullscreenChange,
  onProgressUpdate,
  isCompleted = false,
}: DocumentViewerProps) {
  // Content ref for potential scroll position management
  const contentRef = useRef<HTMLDivElement>(null);
  const [isMarkedComplete, setIsMarkedComplete] = useState(isCompleted);

  // Use the existing useScreenfull hook directly for better browser compatibility
  const {
    elementRef: fullscreenRef,
    isFullscreen: fullscreenState,
    toggleFullscreen,
    enterFullscreen,
    exitFullscreen,
    fullscreenSupported,
  } = useScreenfull({
    onFullscreenChange,
    onError: (_error) => {
      // Silently handle fullscreen errors without disrupting user experience
      // This could be connected to an error tracking service in production
    },
  });

  // Sync external fullscreen state with hook state if provided
  useEffect(() => {
    if (
      isFullscreen !== undefined &&
      isFullscreen !== fullscreenState &&
      fullscreenSupported
    ) {
      if (isFullscreen) {
        enterFullscreen().catch(() => {
          // Silent error handling
        });
      } else if (fullscreenState) {
        exitFullscreen().catch(() => {
          // Silent error handling
        });
      }
    }
  }, [
    isFullscreen,
    fullscreenState,
    enterFullscreen,
    exitFullscreen,
    fullscreenSupported,
  ]);

  // Use either prop-based or hook-based fullscreen state
  const isFullscreenActive =
    isFullscreen !== undefined ? isFullscreen : fullscreenState;

  // Handle document completion
  const handleMarkComplete = useCallback(() => {
    if (onProgressUpdate && !isMarkedComplete) {
      onProgressUpdate();
      setIsMarkedComplete(true);
    }
  }, [onProgressUpdate, isMarkedComplete]);

  // Reset state when lesson changes
  useEffect(() => {
    setIsMarkedComplete(isCompleted);
  }, [isCompleted]);

  return (
    <DocumentContainer
      isFullscreenActive={isFullscreenActive}
      fullscreenRef={fullscreenRef}
    >
      {/* Navigation Controls */}
      <NavigationOverlay
        onPrevious={onPrevious}
        onNext={onNext}
        disablePrevious={disablePrevious}
        disableNext={disableNext}
        alwaysVisible={true}
      />

      {/* Control Buttons */}
      <DocumentControls
        isMarkedComplete={isMarkedComplete}
        isFullscreenActive={isFullscreenActive}
        onMarkComplete={handleMarkComplete}
        onToggleFullscreen={toggleFullscreen}
      />

      {/* Document Content */}
      <DocumentContent
        content={content}
        lessonTitle={lessonTitle}
        isFullscreenActive={isFullscreenActive}
        contentRef={contentRef}
      />

      {/* Keyboard Shortcuts Handler */}
      <KeyboardShortcuts
        toggleFullscreen={toggleFullscreen}
        onPrevious={onPrevious}
        onNext={onNext}
        disablePrevious={disablePrevious}
        disableNext={disableNext}
        handleMarkComplete={handleMarkComplete}
        isMarkedComplete={isMarkedComplete}
        fullscreenSupported={fullscreenSupported}
        hasProgressUpdate={!!onProgressUpdate}
      />
    </DocumentContainer>
  );
});
