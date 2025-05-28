'use client';

import { memo, useCallback, useEffect } from 'react';
import type { KeyboardShortcutsProps } from '../types';

/**
 * Component that handles keyboard shortcuts for document viewer
 */
export const KeyboardShortcuts = memo(function KeyboardShortcuts({
  toggleFullscreen,
  onPrevious,
  onNext,
  disablePrevious,
  disableNext,
  fullscreenSupported,
}: KeyboardShortcutsProps) {
  // Keyboard shortcuts handler
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Only process if we're not in an input field or textarea
      const target = event.target as HTMLElement;
      const isInput =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable;

      if (isInput) return;

      // Fullscreen toggle with 'f' key
      if (event.key.toLowerCase() === 'f' && fullscreenSupported) {
        event.preventDefault();
        toggleFullscreen();
      }

      // Navigation with arrow keys
      if (event.key === 'ArrowLeft' && onPrevious && !disablePrevious) {
        event.preventDefault();
        onPrevious();
      } else if (event.key === 'ArrowRight' && onNext && !disableNext) {
        event.preventDefault();
        onNext();
      }
    },
    [
      toggleFullscreen,
      onPrevious,
      onNext,
      disablePrevious,
      disableNext,
      fullscreenSupported,
    ]
  );

  // Add keyboard event listeners
  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);

  // This component doesn't render anything
  return null;
});
