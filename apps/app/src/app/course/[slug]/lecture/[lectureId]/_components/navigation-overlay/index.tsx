'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface NavigationOverlayProps {
  onPrevious: () => void;
  onNext: () => void;
  disablePrevious?: boolean;
  disableNext?: boolean;
}

export const NavigationOverlay = ({
  onPrevious,
  onNext,
  disablePrevious = false,
  disableNext = false,
}: NavigationOverlayProps) => {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-between opacity-0 transition-opacity group-hover:opacity-100">
      <div className="pointer-events-auto">
        <Button
          variant="ghost"
          onClick={onPrevious}
          disabled={disablePrevious}
          className="bg-purple-600 p-2 hover:bg-purple-700"
        >
          <ChevronLeft className="h-8 w-8 text-white" />
        </Button>
      </div>
      <div className="pointer-events-auto">
        <Button
          variant="ghost"
          onClick={onNext}
          disabled={disableNext}
          className="bg-purple-600 p-2 hover:bg-purple-700"
        >
          <ChevronRight className="h-8 w-8 text-white" />
        </Button>
      </div>
    </div>
  );
};
