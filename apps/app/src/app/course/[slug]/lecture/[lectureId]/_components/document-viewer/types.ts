import type { ReactNode, RefObject } from 'react';

/**
 * Props for the document container component
 */
export interface DocumentContainerProps {
  /** Whether the container is in fullscreen mode */
  isFullscreenActive: boolean;
  /** Reference for fullscreen functionality */
  fullscreenRef: RefObject<HTMLDivElement | null>;
  /** Children components */
  children: ReactNode;
}

/**
 * Props for the document content component
 */
export interface DocumentContentProps {
  /** HTML content to display */
  content: string;
  /** Title of the lesson */
  lessonTitle?: string;
  /** Whether the container is in fullscreen mode */
  isFullscreenActive: boolean;
  /** Reference for content div */
  contentRef: RefObject<HTMLDivElement | null>;
}

/**
 * Props for the document controls component
 */
export interface DocumentControlsProps {
  /** Whether the document is marked as complete */
  isMarkedComplete: boolean;
  /** Whether fullscreen is active */
  isFullscreenActive: boolean;
  /** Handler for marking document as complete */
  onMarkComplete: () => void;
  /** Handler for toggling fullscreen */
  onToggleFullscreen: () => void;
}

/**
 * Props for the keyboard shortcuts handler
 */
export interface KeyboardShortcutsProps {
  /** Handler for toggling fullscreen */
  toggleFullscreen: () => void;
  /** Handler for navigating to previous lesson */
  onPrevious?: () => void;
  /** Handler for navigating to next lesson */
  onNext?: () => void;
  /** Whether previous navigation is disabled */
  disablePrevious: boolean;
  /** Whether next navigation is disabled */
  disableNext: boolean;
  /** Handler for marking document as complete */
  handleMarkComplete: () => void;
  /** Whether the document is marked as complete */
  isMarkedComplete: boolean;
  /** Whether fullscreen is supported */
  fullscreenSupported: boolean;
  /** Whether progress updates are enabled */
  hasProgressUpdate: boolean;
}
