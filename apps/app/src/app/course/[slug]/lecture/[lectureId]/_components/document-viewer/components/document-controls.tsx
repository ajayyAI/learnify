'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { Maximize2, Minimize2 } from 'lucide-react';
import { memo } from 'react';
import type { DocumentControlsProps } from '../types';

/**
 * Controls for the document viewer (fullscreen button)
 */
export const DocumentControls = memo(function DocumentControls({
  isFullscreenActive,
  onToggleFullscreen,
}: DocumentControlsProps) {
  return (
    <div className="absolute right-4 bottom-4 z-40">
      <Button
        variant="outline"
        onClick={onToggleFullscreen}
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
  );
});
