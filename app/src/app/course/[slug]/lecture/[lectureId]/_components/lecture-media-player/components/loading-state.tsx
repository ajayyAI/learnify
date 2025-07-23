'use client';

import { Loader2 } from 'lucide-react';
import { memo } from 'react';

/**
 * Loading state component for the media player
 */
export const LoadingState = memo(function LoadingState() {
  return (
    <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-lg border border-white/20 bg-black/80">
      <Loader2 className="h-8 w-8 animate-spin text-purple-400" />
    </div>
  );
});
