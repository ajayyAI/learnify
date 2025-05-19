'use client';

import { HtmlParser } from '@/components/global/html-parser';
import { useScreenfull } from '@/hooks/fullscreen';
import { Button } from '@learnify/design-system/components/ui/button';
import { cn } from '@learnify/design-system/lib/utils';
import { Check, Maximize2, Minimize2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { NavigationOverlay } from '../navigation-overlay';
import type { DocumentViewerProps } from '../types';

/**
 * DocumentViewer component for rendering document content with progress tracking
 */
export const DocumentViewer = ({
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
}: DocumentViewerProps) => {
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

      // Mark as complete with 'c' key
      if (
        event.key.toLowerCase() === 'c' &&
        !isMarkedComplete &&
        onProgressUpdate
      ) {
        event.preventDefault();
        handleMarkComplete();
      }
    },
    [
      toggleFullscreen,
      onPrevious,
      onNext,
      disablePrevious,
      disableNext,
      onProgressUpdate,
      isMarkedComplete,
      handleMarkComplete,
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

  return (
    <div
      ref={fullscreenRef}
      className={cn(
        'w-full',
        'aspect-video',
        'bg-gradient-to-b',
        'from-black/95',
        'group',
        'relative',
        'to-black/90',
        isFullscreenActive && 'h-screen'
      )}
    >
      {/* Navigation Controls - Positioned on the sides */}
      <NavigationOverlay
        onPrevious={onPrevious}
        onNext={onNext}
        disablePrevious={disablePrevious}
        disableNext={disableNext}
        alwaysVisible={true}
      />

      {/* Control Buttons */}
      <div className="absolute right-4 bottom-4 z-40 flex items-center gap-2">
        {/* Mark complete button */}
        {!isMarkedComplete && (
          <Button
            variant="outline"
            onClick={handleMarkComplete}
            className="hidden h-8 items-center rounded-full border-0 bg-white/15 px-3 text-white hover:bg-white/25 hover:text-white sm:flex sm:h-10"
            size="sm"
            title="Mark as completed"
          >
            <Check className="mr-1 h-3 w-3 sm:h-4 sm:w-4" />
            <span className="text-xs sm:text-sm">Mark complete</span>
          </Button>
        )}
        <Button
          variant="outline"
          onClick={toggleFullscreen}
          className="flex h-8 w-8 items-center justify-center rounded-full border-0 bg-white/15 p-0 text-white hover:bg-white/25 hover:text-white sm:h-10 sm:w-10"
          size="icon"
          title={isFullscreenActive ? 'Exit Fullscreen' : 'Enter Fullscreen'}
        >
          {isFullscreenActive ? (
            <Minimize2 className="h-3 w-3 sm:h-4 sm:w-4" />
          ) : (
            <Maximize2 className="h-3 w-3 sm:h-4 sm:w-4" />
          )}
        </Button>
      </div>

      {/* Content Container with custom scrollbar styling */}
      <div className="custom-scrollbar absolute inset-0 overflow-y-auto">
        <div
          className={cn(
            'mx-auto flex w-full max-w-4xl flex-col px-16 pt-12 pb-24',
            isFullscreenActive ? 'px-20 pt-16' : 'px-16 pt-12'
          )}
          ref={contentRef}
        >
          {/* Lesson Title */}
          {lessonTitle && (
            <h1 className="mb-6 font-bold text-2xl text-white">
              {lessonTitle}
            </h1>
          )}

          {/* Document Content */}
          <div
            className={cn(
              'prose prose-lg dark:prose-invert w-full max-w-none',
              'prose-headings:mt-6 prose-headings:mb-4 prose-headings:font-semibold prose-headings:text-white',
              'prose-h1:text-2xl prose-h2:text-xl prose-h3:text-lg',
              'prose-p:my-3 prose-p:text-gray-100 prose-p:leading-7',
              'prose-strong:font-medium prose-strong:text-white',
              'prose-a:text-purple-300 prose-a:no-underline hover:prose-a:underline',
              'prose-li:my-1 prose-li:text-gray-100',
              'prose-pre:rounded-md prose-pre:bg-gray-900/70 prose-pre:p-4 prose-pre:text-gray-100',
              'prose-code:rounded prose-code:bg-gray-900/50 prose-code:px-1 prose-code:py-0.5 prose-code:text-purple-300',
              'prose-img:mx-auto prose-img:rounded-lg',
              'prose-hr:border-gray-700'
            )}
          >
            <HtmlParser html={content} />
          </div>
        </div>
      </div>

      <style jsx global>{`
        /* Custom scrollbar styling for document viewer */
        .custom-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: rgba(255, 255, 255, 0.1) transparent;
        }
        
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: rgba(255, 255, 255, 0.1);
          border-radius: 4px;
        }
        
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background-color: rgba(255, 255, 255, 0.2);
        }
      `}</style>
    </div>
  );
};
