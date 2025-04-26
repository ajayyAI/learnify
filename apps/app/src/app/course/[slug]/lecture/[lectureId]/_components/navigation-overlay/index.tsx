'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { cn } from '@learnify/design-system/lib/utils';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface NavigationOverlayProps {
  onPrevious: () => void;
  onNext: () => void;
  disablePrevious?: boolean;
  disableNext?: boolean;
  alwaysVisible?: boolean;
  className?: string;
}

export const NavigationOverlay = ({
  onPrevious,
  onNext,
  disablePrevious = false,
  disableNext = false,
  alwaysVisible = false,
  className,
}: NavigationOverlayProps) => {
  return (
    <div
      className={cn(
        'absolute inset-0 z-20 flex items-center justify-between',
        'transition-opacity duration-300 ease-in-out',
        alwaysVisible
          ? 'pointer-events-auto opacity-100'
          : 'pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100',
        className
      )}
    >
      <div
        className={cn(
          'pointer-events-auto pl-4',
          alwaysVisible ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
          'transition-opacity duration-300'
        )}
      >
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

      <div
        className={cn(
          'pointer-events-auto pr-4',
          alwaysVisible ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
          'transition-opacity duration-300'
        )}
      >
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
    </div>
  );
};
