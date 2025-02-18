'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface NavigationOverlayProps {
  onPrevious: () => void;
  onNext: () => void;
}

export const NavigationOverlay = ({
  onPrevious,
  onNext,
}: NavigationOverlayProps) => {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-between opacity-0 transition-opacity group-hover:opacity-100">
      <div className="pointer-events-auto">
        <Button
          variant="ghost"
          onClick={onPrevious}
          className="bg-purple-600 p-2 hover:bg-purple-700"
        >
          <ChevronLeft className="h-8 w-8 text-white" />
        </Button>
      </div>
      <div className="pointer-events-auto">
        <Button
          variant="ghost"
          onClick={onNext}
          className="bg-purple-600 p-2 hover:bg-purple-700"
        >
          <ChevronRight className="h-8 w-8 text-white" />
        </Button>
      </div>
    </div>
  );
};
