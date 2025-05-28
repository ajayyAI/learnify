'use client';

import { useCelebratedCoursesStore } from '@/hooks/course-watching/use-celebrated-courses-store';
import { useOnLessonCompleted } from '@/hooks/course-watching/use-on-lesson-completed';
import { useUserCourseProgress } from '@/hooks/course-watching/use-user-progress';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type React from 'react';

const CourseCompletionCelebration = dynamic(
  () =>
    import('@/components/global/course-completion-celebration').then(
      (mod) => mod.CourseCompletionCelebration
    ),
  {
    ssr: false,
    loading: () => null,
  }
);

type CourseCompletionProviderProps = {
  courseId: string;
  courseTitle: string;
  children: React.ReactNode;
  isEnrolled?: boolean;
};

export const CourseCompletionProvider = ({
  courseId,
  courseTitle,
  children,
  isEnrolled = false,
}: CourseCompletionProviderProps) => {
  const [showCelebration, setShowCelebration] = useState(false);
  const router = useRouter();
  const autoDismissTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Get the celebrated courses store
  const { hasCelebrated, markCourseAsCelebrated } = useCelebratedCoursesStore();

  const { data: userProgress, refetch: refetchUserProgress } =
    useUserCourseProgress(courseId, { enabled: isEnrolled && !!courseId });

  // Check if course is completed
  const isCourseCompleted = useMemo(
    () => userProgress?.progressPercentage === 100,
    [userProgress]
  );

  // Auto-dismiss celebration after a set time
  const CELEBRATION_AUTO_DISMISS_MS = 15000; // 15 seconds

  // Handle course completion
  useEffect(() => {
    if (isCourseCompleted && !hasCelebrated(courseId)) {
      setShowCelebration(true);
      markCourseAsCelebrated(courseId);

      // Set auto-dismiss timer
      autoDismissTimerRef.current = setTimeout(() => {
        setShowCelebration(false);
      }, CELEBRATION_AUTO_DISMISS_MS);
    }

    return () => {
      // Clear timer on unmount or when dependencies change
      if (autoDismissTimerRef.current) {
        clearTimeout(autoDismissTimerRef.current);
      }
    };
  }, [isCourseCompleted, courseId, hasCelebrated, markCourseAsCelebrated]);

  // Define a delay constant for refetching progress
  const REFETCH_PROGRESS_DELAY_MS = 2000; // 2 seconds, adjust as needed

  // Refetch progress when lessons are completed
  useOnLessonCompleted(courseId, () => {
    // Introduce a delay before refetching
    const timerId = setTimeout(() => {
      refetchUserProgress();
    }, REFETCH_PROGRESS_DELAY_MS);

    // Clear the timeout if the component unmounts or courseId changes
    return () => clearTimeout(timerId);
  });

  const handleCloseCelebration = useCallback(() => {
    setShowCelebration(false);

    // Clear auto-dismiss timer when manually closed
    if (autoDismissTimerRef.current) {
      clearTimeout(autoDismissTimerRef.current);
      autoDismissTimerRef.current = null;
    }
  }, []);

  const handleViewCertificate = useCallback(() => {
    setShowCelebration(false);

    // Clear auto-dismiss timer when navigating away
    if (autoDismissTimerRef.current) {
      clearTimeout(autoDismissTimerRef.current);
      autoDismissTimerRef.current = null;
    }

    router.push('/certificates');
  }, [router]);

  return (
    <>
      {children}
      {showCelebration && (
        <CourseCompletionCelebration
          courseTitle={courseTitle}
          onClose={handleCloseCelebration}
          show={showCelebration}
          onViewCertificate={handleViewCertificate}
        />
      )}
    </>
  );
};
