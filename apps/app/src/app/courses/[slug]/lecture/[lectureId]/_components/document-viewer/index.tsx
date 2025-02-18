'use client';

import { HtmlParser } from '@/components/global/html-parser';
import { Button } from '@learnify/design-system/components/ui/button';
import { Maximize2, Minimize2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { NavigationOverlay } from '../navigation-overlay';

interface DocumentViewerProps {
  content: string;
  onPrevious: () => void;
  onNext: () => void;
  disablePrevious: boolean;
  disableNext: boolean;
}

export const DocumentViewer = ({
  content,
  onPrevious,
  onNext,
  disablePrevious,
  disableNext,
}: DocumentViewerProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFullScreen, setIsFullScreen] = useState(false);

  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      document
        .exitFullscreen()
        .then(() => setIsFullScreen(false))
        .catch(console.error);
    } else {
      containerRef.current
        .requestFullscreen()
        .then(() => setIsFullScreen(true))
        .catch(console.error);
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullScreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () =>
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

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

      <div className="h-full overflow-auto">
        <div className="flex min-h-full items-center justify-center p-4 py-20">
          <div className="prose dark:prose-invert w-full max-w-3xl text-white">
            <HtmlParser html={content} />
          </div>
        </div>
      </div>
    </div>
  );
};
