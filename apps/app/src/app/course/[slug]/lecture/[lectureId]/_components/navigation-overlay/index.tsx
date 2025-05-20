'use client';

import { useLectureUIStore } from '@/store/lecture';
import { Button } from '@learnify/design-system/components/ui/button';
import { cn } from '@learnify/design-system/lib/utils';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';

interface NavigationOverlayProps {
  onPrevious: () => void;
  onNext: () => void;
  disablePrevious?: boolean;
  disableNext?: boolean;
  alwaysVisible?: boolean;
  className?: string;
  isVideo?: boolean;
}

// Type for document with vendor-prefixed fullscreen APIs
type DocumentWithFullscreen = Document & {
  webkitFullscreenElement?: Element | null;
  mozFullScreenElement?: Element | null;
  msFullscreenElement?: Element | null;
};

// Custom hook for fullscreen detection
const useFullscreenDetection = () => {
  const [isInFullscreenContext, setIsInFullscreenContext] = useState(false);

  // Fullscreen change handler
  const handleFullscreenChange = useCallback(() => {
    const doc = document as DocumentWithFullscreen;
    const isFullscreenActive = Boolean(
      document.fullscreenElement ||
        doc.webkitFullscreenElement ||
        doc.mozFullScreenElement ||
        doc.msFullscreenElement
    );
    setIsInFullscreenContext(isFullscreenActive);
  }, []);

  // Set up event listeners
  useEffect(() => {
    // Initial check
    handleFullscreenChange();

    // Add event listeners
    const events = [
      'fullscreenchange',
      'webkitfullscreenchange',
      'mozfullscreenchange',
      'MSFullscreenChange',
    ] as const;

    events.forEach((event) => {
      document.addEventListener(event, handleFullscreenChange);
    });

    return () => {
      events.forEach((event) => {
        document.removeEventListener(event, handleFullscreenChange);
      });
    };
  }, [handleFullscreenChange]);

  return { isInFullscreenContext };
};

export const NavigationOverlay = ({
  onPrevious,
  onNext,
  disablePrevious = false,
  disableNext = false,
  alwaysVisible = false,
  className,
  isVideo = false,
}: NavigationOverlayProps) => {
  const { isFullscreen } = useLectureUIStore();
  const { isInFullscreenContext } = useFullscreenDetection();
  const useFullscreenStyling = isFullscreen || isInFullscreenContext;

  // Memoize button props to prevent unnecessary re-renders
  const buttonBaseProps = useMemo(
    () => ({
      variant: 'outline' as const,
      className:
        'flex items-center justify-center rounded-full transition-all duration-200 ease-in-out',
    }),
    []
  );

  const buttonSizeProps = useMemo(
    () => ({
      className: 'h-7 w-7 sm:h-10 sm:w-10',
    }),
    []
  );

  const buttonStateProps = useMemo(
    () => ({
      disabled: {
        className: 'opacity-40 cursor-not-allowed hover:scale-100',
      },
      enabled: {
        className:
          'opacity-90 hover:scale-105 hover:bg-purple-600/80 hover:text-white',
      },
    }),
    []
  );

  const buttonStyleProps = useMemo(
    () => ({
      className: 'border-0 bg-purple-600/90 p-0 text-white',
    }),
    []
  );

  return (
    <div
      className={cn(
        'pointer-events-none absolute inset-0 flex items-center justify-between',
        'transition-opacity duration-300 ease-in-out',
        useFullscreenStyling ? 'z-[9999]' : 'z-20',
        isVideo
          ? 'opacity-0 group-hover:opacity-100'
          : alwaysVisible
            ? 'opacity-100'
            : 'opacity-0 group-hover:opacity-100',
        className
      )}
    >
      <div
        className={cn(
          'pointer-events-auto pl-4 transition-opacity duration-300',
          !alwaysVisible && 'opacity-0 group-hover:opacity-100'
        )}
      >
        <Button
          {...buttonBaseProps}
          onClick={onPrevious}
          disabled={disablePrevious}
          className={cn(
            buttonBaseProps.className,
            buttonSizeProps.className,
            buttonStyleProps.className,
            disablePrevious
              ? buttonStateProps.disabled.className
              : buttonStateProps.enabled.className,
            'focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2',
            useFullscreenStyling && 'shadow-lg'
          )}
          aria-label="Previous lesson"
        >
          <ChevronLeft className="h-6 w-6" />
        </Button>
      </div>

      <div
        className={cn(
          'pointer-events-auto pr-4 transition-opacity duration-300',
          !alwaysVisible && 'opacity-0 group-hover:opacity-100'
        )}
      >
        <Button
          {...buttonBaseProps}
          onClick={onNext}
          disabled={disableNext}
          className={cn(
            buttonBaseProps.className,
            buttonSizeProps.className,
            buttonStyleProps.className,
            disableNext
              ? buttonStateProps.disabled.className
              : buttonStateProps.enabled.className,
            'focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2',
            useFullscreenStyling && 'shadow-lg'
          )}
          aria-label="Next lesson"
        >
          <ChevronRight className="h-6 w-6" />
        </Button>
      </div>
    </div>
  );
};
