'use client';

import { useOnLessonCompleted } from '@/hooks/course-watching/use-on-lesson-completed';
import { useUserCourseProgress } from '@/hooks/course-watching/use-user-progress';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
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
};

export const CourseCompletionProvider = ({
  courseId,
  courseTitle,
  children,
}: CourseCompletionProviderProps) => {
  const [showCelebration, setShowCelebration] = useState(false);
  const router = useRouter();

  const { data: userProgress, refetch: refetchUserProgress } =
    useUserCourseProgress(courseId, { enabled: !!courseId });

  // Check if course is completed
  const isCourseCompleted = useMemo(
    () => userProgress?.progressPercentage === 100,
    [userProgress]
  );

  // Handle course completion
  useEffect(() => {
    if (isCourseCompleted) {
      setShowCelebration(true);
    }
  }, [isCourseCompleted]);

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
  }, []);

  const handleViewCertificate = useCallback(() => {
    setShowCelebration(false);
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
