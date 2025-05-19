'use client';

import { useCallback } from 'react';
import type { ProgressTrackingState } from './types';

/**
 * Hook for smart resume functionality
 */
export function useSmartResume(state: ProgressTrackingState): {
  showSmartResume: boolean;
  handleSmartResume: () => void;
  handleRestartVideo: () => void;
} {
  const { playerRef, lastPositionRef, showSmartResume, setShowSmartResume } =
    state;

  // Smart resume functionality
  const handleSmartResume = useCallback(() => {
    setShowSmartResume(false);
    // Player will automatically start from lastPositionRef.current
  }, [setShowSmartResume]);

  const handleRestartVideo = useCallback(() => {
    setShowSmartResume(false);
    lastPositionRef.current = 0;
    if (playerRef.current) {
      playerRef.current.currentTime = 0;
    }
  }, [setShowSmartResume, lastPositionRef, playerRef]);

  return {
    showSmartResume,
    handleSmartResume,
    handleRestartVideo,
  };
}
