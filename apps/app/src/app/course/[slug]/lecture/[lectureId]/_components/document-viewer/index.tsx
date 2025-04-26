'use client';

import { HtmlParser } from '@/components/global/html-parser';
import { useFullscreen } from '@/hooks/full-screen';
import { Button } from '@learnify/design-system/components/ui/button';
import { Maximize2, Minimize2 } from 'lucide-react';
import { useCallback, useEffect, useRef } from 'react';
import { NavigationOverlay } from '../navigation-overlay';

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
}: DocumentViewerProps) => {
  const { containerRef, isFullScreen, toggleFullscreen } = useFullscreen();
  const progressTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const hasUpdatedProgressRef = useRef<boolean>(false);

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
      className={`group relative w-full bg-black ${
        isFullScreen ? 'h-screen' : 'aspect-video'
      }`}
    >
      <div className="absolute top-2 right-2 z-30">
        <Button
          variant="ghost"
          onClick={toggleFullscreen}
          className="flex items-center gap-1 bg-black/50 text-white hover:bg-black/70"
          size="sm"
        >
          {isFullScreen ? (
            <>
              <Minimize2 className="h-4 w-4" />
              <span className="hidden sm:inline">Exit</span>
            </>
          ) : (
            <>
              <Maximize2 className="h-4 w-4" />
              <span className="hidden sm:inline">Fullscreen</span>
            </>
          )}
        </Button>
      </div>

      <NavigationOverlay
        onPrevious={onPrevious}
        onNext={onNext}
        disablePrevious={disablePrevious}
        disableNext={disableNext}
      />

      <div className="absolute inset-0 overflow-auto">
        <div className="flex min-h-full items-center justify-center p-4 py-20">
          <div className="prose dark:prose-invert w-full max-w-3xl text-white">
            <HtmlParser html={content} />
          </div>
        </div>
      </div>
    </div>
  );
};
