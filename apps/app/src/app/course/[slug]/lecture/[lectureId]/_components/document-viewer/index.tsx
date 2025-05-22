'use client';

import { useScreenfull } from '@/hooks/fullscreen';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { NavigationOverlay } from '../navigation-overlay';
import {
  DocumentContainer,
  DocumentContent,
  DocumentControls,
  KeyboardShortcuts,
} from './components';

/**
 * Props for the document viewer component
 */
export interface DocumentViewerProps {
  /** HTML content to display */
  content: string;
  /** Title of the lesson */
  lessonTitle?: string;

  /* navigation / fullscreen flags */
  isFullscreen?: boolean;
  onFullscreenChange?: (isFs: boolean) => void;
  onPrevious?: () => void;
  onNext?: () => void;
  disablePrevious?: boolean;
  disableNext?: boolean;

  /** Completion */
  isCompleted?: boolean;
  onRequestComplete: () => void;
}

/**
 * Pure UI component – progress logic now comes from parent.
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
  onRequestComplete,
  isCompleted = false,
}: DocumentViewerProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [isMarkedComplete, setIsMarkedComplete] = useState(isCompleted);

  /* ------------------------ fullscreen hook ------------------------ */
  const {
    elementRef: fullscreenRef,
    isFullscreen: fullscreenState,
    toggleFullscreen,
    enterFullscreen,
    exitFullscreen,
    fullscreenSupported,
  } = useScreenfull({ onFullscreenChange });

  /* keep external state in sync */
  useEffect(() => {
    if (
      isFullscreen !== undefined &&
      isFullscreen !== fullscreenState &&
      fullscreenSupported
    ) {
      // biome-ignore lint/suspicious/noEmptyBlockStatements: <explanation>
      (isFullscreen ? enterFullscreen : exitFullscreen)().catch(() => {});
    }
  }, [
    isFullscreen,
    fullscreenState,
    fullscreenSupported,
    enterFullscreen,
    exitFullscreen,
  ]);

  const isFs = isFullscreen ?? fullscreenState;

  /* ------------------------ completion ------------------------ */
  const handleMarkComplete = useCallback(() => {
    // Only request completion if not already marked as complete
    if (!isMarkedComplete) {
      onRequestComplete();
      setIsMarkedComplete(true);
    }
  }, [isMarkedComplete, onRequestComplete]);

  // Keep local state in sync with parent's completed state
  useEffect(() => {
    if (isCompleted !== isMarkedComplete) {
      setIsMarkedComplete(isCompleted);
    }
  }, [isCompleted, isMarkedComplete]);

  /* ------------------------ render ------------------------ */
  return (
    <DocumentContainer isFullscreenActive={isFs} fullscreenRef={fullscreenRef}>
      <NavigationOverlay
        // biome-ignore lint/suspicious/noEmptyBlockStatements: <explanation>
        onPrevious={onPrevious ?? (() => {})}
        // biome-ignore lint/suspicious/noEmptyBlockStatements: <explanation>
        onNext={onNext ?? (() => {})}
        disablePrevious={disablePrevious}
        disableNext={disableNext}
        alwaysVisible
      />

      <DocumentControls
        isMarkedComplete={isMarkedComplete}
        isFullscreenActive={isFs}
        onMarkComplete={handleMarkComplete}
        onToggleFullscreen={toggleFullscreen}
      />

      <DocumentContent
        content={content}
        lessonTitle={lessonTitle}
        isFullscreenActive={isFs}
        contentRef={contentRef}
      />

      <KeyboardShortcuts
        toggleFullscreen={toggleFullscreen}
        onPrevious={onPrevious}
        onNext={onNext}
        disablePrevious={!!disablePrevious}
        disableNext={!!disableNext}
        handleMarkComplete={handleMarkComplete}
        isMarkedComplete={isMarkedComplete}
        fullscreenSupported={fullscreenSupported}
        hasProgressUpdate
      />
    </DocumentContainer>
  );
});
