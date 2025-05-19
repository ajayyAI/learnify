'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { useEffect, useState } from 'react';

interface SmartResumeOverlayProps {
  startTime: number;
  duration: number;
  onResume: () => void;
  onRestart: () => void;
  autoResumeDelay?: number;
}

/**
 * Smart Resume Overlay component
 * Provides a user-friendly way to resume watching from a previous position
 * or start from the beginning
 */
export const SmartResumeOverlay = ({
  startTime,
  duration,
  onResume,
  onRestart,
  autoResumeDelay = 5,
}: SmartResumeOverlayProps) => {
  const [countdown, setCountdown] = useState(autoResumeDelay);

  // Auto-resume countdown
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }

    onResume();
  }, [countdown, onResume]);

  // Only show if we have a meaningful position to resume from (>10s and <90%)
  if (!startTime || startTime < 10 || startTime / duration > 0.9) {
    return null;
  }

  // Format time as MM:SS
  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80">
      <div className="rounded-lg bg-white/10 p-6 backdrop-blur-md">
        <h3 className="mb-4 font-medium text-white text-xl">Resume Watching</h3>
        <p className="mb-6 text-gray-200">
          Would you like to continue from {formatTime(startTime)}?
          <br />
          <span className="text-gray-400 text-sm">
            Resuming in {countdown} seconds...
          </span>
        </p>
        <div className="flex gap-3">
          <Button
            className="border-white/20 text-white hover:bg-white/10 hover:text-white"
            onClick={onRestart}
            variant="outline"
            type="button"
          >
            Start Over
          </Button>
          <Button
            className="bg-gradient-to-r from-purple-600 to-purple-400 hover:from-purple-700 hover:to-purple-500"
            onClick={onResume}
            type="button"
          >
            Resume Now
          </Button>
        </div>
      </div>
    </div>
  );
};
