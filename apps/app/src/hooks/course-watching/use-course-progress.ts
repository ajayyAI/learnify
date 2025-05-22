import type { UserProgress } from '@learnify/types/dist/course/watching';
import { useCallback, useEffect, useRef, useState } from 'react';
import { STORAGE_KEYS } from './progress-tracking/constants';
import { useUserProgress } from './use-user-progress';

interface UseCourseProgressProps {
  courseId?: string;
  isEnrolled: boolean;
}

interface UseCourseProgressReturn {
  progress?: UserProgress;
  showCompletionCelebration: boolean;
  handleCloseCelebration: () => void;
  isLoading: boolean;
  error: Error | null;
  isEnrolled: boolean;
}

/**
 * Handles course progress tracking and completion celebration
 */
export function useCourseProgress({
  courseId,
  isEnrolled,
}: UseCourseProgressProps): UseCourseProgressReturn {
  const [showCelebration, setShowCelebration] = useState<boolean>(false);
  const hasShownCelebration = useRef(false);
  const prevProgress = useRef<number | undefined>(undefined);

  // Fetch user progress
  const {
    data: progress,
    error,
    isLoading,
  } = useUserProgress(courseId || '', {
    enabled: !!courseId && isEnrolled,
  });

  // Handle completion celebration
  useEffect(() => {
    if (!courseId || !progress) return;

    const storageKey = `${STORAGE_KEYS.COMPLETION_CELEBRATION_SHOWN}_${courseId}`;
    const isComplete = progress.progressPercentage === 100;
    const isNewCompletion = prevProgress.current !== 100 && isComplete;

    // Only show celebration for new completions
    if (isNewCompletion && !hasShownCelebration.current) {
      hasShownCelebration.current = true;
      setShowCelebration(true);
      localStorage.setItem(storageKey, 'true');
    }

    // Update previous progress
    prevProgress.current = progress.progressPercentage;
  }, [progress, courseId]);

  const handleCloseCelebration = useCallback((): void => {
    setShowCelebration(false);
  }, []);

  return {
    progress,
    showCompletionCelebration: showCelebration,
    handleCloseCelebration,
    isLoading,
    error: error || null,
    isEnrolled,
  };
}
