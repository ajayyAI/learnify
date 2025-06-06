'use client';

import { useScreenfull } from '@/hooks/fullscreen';
import { memo, useEffect, useRef } from 'react';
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
}: DocumentViewerProps) {
  const contentRef = useRef<HTMLDivElement>(null);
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
        isFullscreenActive={isFs}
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
        fullscreenSupported={fullscreenSupported}
        hasProgressUpdate={false}
      />
    </DocumentContainer>
  );
});
