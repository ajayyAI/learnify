'use client';

import { HtmlParser } from '@/components/global/html-parser';
import { useScreenfull } from '@/hooks/fullscreen';
import { useLectureStore } from '@/store/lecture';
import { Button } from '@learnify/design-system/components/ui/button';
import { cn } from '@learnify/design-system/lib/utils';
import { ChevronLeft, ChevronRight, Maximize2, Minimize2 } from 'lucide-react';
import { useCallback, useEffect, useRef } from 'react';

interface DocumentViewerProps {
  content: string;
  onPrevious: () => void;
  onNext: () => void;
  disablePrevious: boolean;
  disableNext: boolean;
  onProgressUpdate?: (data: {
    isCompleted: boolean;
    progressPercentage: number;
  }) => void;
  isEnrolled?: boolean;
  isCompleted?: boolean;
  lessonTitle?: string;
  isFullscreen?: boolean;
  onFullscreenChange?: (isFullscreen: boolean) => void;
}

export const DocumentViewer = ({
  content,
  onPrevious,
  onNext,
  disablePrevious,
  disableNext,
  onProgressUpdate,
  isEnrolled = false,
  isCompleted = false,
  lessonTitle = '',
  isFullscreen,
  onFullscreenChange,
}: DocumentViewerProps) => {
  const progressTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const hasUpdatedProgressRef = useRef<boolean>(false);

  // Use Zustand store for fullscreen state
  const { setFullscreen: storeSetFullscreen } = useLectureStore();

  // Use screenfull hook for native fullscreen handling
  const {
    elementRef: containerRef,
    isFullscreen: nativeFullscreen,
    toggleFullscreen: nativeToggleFullscreen,
    exitFullscreen,
    fullscreenSupported,
  } = useScreenfull({
    onFullscreenChange: (fullscreenState) => {
      // Sync with store or props
      if (onFullscreenChange) {
        onFullscreenChange(fullscreenState);
      } else {
        storeSetFullscreen(fullscreenState);
      }
    },
    onError: (_error) => {
      // Silent error handling - we don't want to disrupt the user experience
      // with fullscreen errors, but we might want to log them in production
    },
  });

  // Use either prop-based or native fullscreen state
  const isFullscreenActive =
    isFullscreen !== undefined ? isFullscreen : nativeFullscreen;

  // Handle fullscreen toggle with native API
  const toggleFullscreen = useCallback(async () => {
    if (fullscreenSupported) {
      // Use await to ensure the promise resolves
      await nativeToggleFullscreen();
    } else if (onFullscreenChange) {
      // Fallback for unsupported browsers
      onFullscreenChange(!isFullscreenActive);
    } else {
      // Last resort fallback to store
      storeSetFullscreen(!isFullscreenActive);
    }
  }, [
    fullscreenSupported,
    nativeToggleFullscreen,
    isFullscreenActive,
    onFullscreenChange,
    storeSetFullscreen,
  ]);

  // Sync external fullscreen state with native state
  useEffect(() => {
    if (
      isFullscreen !== undefined &&
      isFullscreen !== nativeFullscreen &&
      fullscreenSupported
    ) {
      if (isFullscreen) {
        // Use enterFullscreen directly instead of toggle
        nativeToggleFullscreen().catch(() => {
          // Silent catch - we don't want to disrupt the user experience
        });
      } else if (!isFullscreen && nativeFullscreen) {
        exitFullscreen().catch(() => {
          // Silent catch - we don't want to disrupt the user experience
        });
      }
    }
  }, [
    isFullscreen,
    nativeFullscreen,
    nativeToggleFullscreen,
    exitFullscreen,
    fullscreenSupported,
  ]);

  // Track document viewing progress with debouncing on 5s view
  const updateProgress = useCallback(() => {
    // Skip if not enrolled, no update function, already completed, or already updated
    if (
      !onProgressUpdate ||
      !isEnrolled ||
      isCompleted ||
      hasUpdatedProgressRef.current
    ) {
      return;
    }

    // Clear any existing timeout
    if (progressTimeoutRef.current) {
      clearTimeout(progressTimeoutRef.current);
    }

    // Set a new timeout to update progress after 5 seconds
    progressTimeoutRef.current = setTimeout(() => {
      onProgressUpdate({
        isCompleted: true,
        progressPercentage: 100,
      });
      hasUpdatedProgressRef.current = true;
    }, 5000);
  }, [onProgressUpdate, isEnrolled, isCompleted]);

  // Start progress tracking when component mounts
  useEffect(() => {
    // Reset the progress update flag when the lesson changes
    hasUpdatedProgressRef.current = isCompleted;

    // Start progress tracking
    updateProgress();

    // Clean up on unmount
    return () => {
      if (progressTimeoutRef.current) {
        clearTimeout(progressTimeoutRef.current);
      }
    };
  }, [updateProgress, isCompleted]);

  return (
    <div
      ref={containerRef}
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
      <div className="-translate-y-1/2 absolute top-1/2 left-4 z-40">
        <Button
          variant="outline"
          onClick={onPrevious}
          disabled={disablePrevious}
          className={cn(
            'flex h-12 w-12 items-center justify-center rounded-full',
            'border-0 bg-purple-600/90 p-0 text-white',
            'transition-all duration-200 ease-in-out',
            'hover:scale-105 hover:bg-purple-600/80 hover:text-white',
            'disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100',
            disablePrevious ? 'opacity-40' : 'opacity-90'
          )}
          aria-label="Previous lesson"
        >
          <ChevronLeft className="h-6 w-6" />
        </Button>
      </div>

      <div className="-translate-y-1/2 absolute top-1/2 right-4 z-40">
        <Button
          variant="outline"
          onClick={onNext}
          disabled={disableNext}
          className={cn(
            'flex h-12 w-12 items-center justify-center rounded-full',
            'border-0 bg-purple-600/90 p-0 text-white',
            'transition-all duration-200 ease-in-out',
            'hover:scale-105 hover:bg-purple-600/80 hover:text-white',
            'disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100',
            disableNext ? 'opacity-40' : 'opacity-90'
          )}
          aria-label="Next lesson"
        >
          <ChevronRight className="h-6 w-6" />
        </Button>
      </div>

      {/* Fullscreen Toggle Button - Moved to bottom right */}
      <div className="absolute right-4 bottom-4 z-40">
        <Button
          variant="outline"
          onClick={toggleFullscreen}
          className="flex h-10 w-10 items-center justify-center rounded-full border-0 bg-white/15 p-0 text-white hover:bg-white/25 hover:text-white"
          size="icon"
          title={isFullscreenActive ? 'Exit Fullscreen' : 'Enter Fullscreen'}
        >
          {isFullscreenActive ? (
            <Minimize2 className="h-4 w-4" />
          ) : (
            <Maximize2 className="h-4 w-4" />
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
