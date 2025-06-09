'use client';
import { useCourseProgressStats } from '@/hooks/course-watching/progress-tracking/hooks/use-course-progress-stats';
import { useCelebratedCoursesStore } from '@/hooks/course-watching/use-celebrated-courses-store';
import { useCourseCompletionSync } from '@/hooks/course-watching/use-course-completion-sync';
import type { useTransformedCourseStructure } from '@/hooks/course-watching/use-transformed-course-structure';
import { SERVER } from '@/lib/env/server';
import { getUserProgress } from '@/services';
import type { EnrollmentStatus } from '@/types';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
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
  enrollment?: {
    id: string;
    status: EnrollmentStatus;
    progressPercentage: number;
    completedAt: string | null;
  } | null;
  transformedStructure?: ReturnType<typeof useTransformedCourseStructure>;
};

export const CourseCompletionProvider = ({
  courseId,
  courseTitle,
  children,
  isEnrolled = false,
  enrollment = null,
  transformedStructure,
}: CourseCompletionProviderProps) => {
  const [showCelebration, setShowCelebration] = useState(false);
  const [isCheckingCompletion, setIsCheckingCompletion] = useState(false);
  const router = useRouter();
  const autoDismissTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastCallRef = useRef<number>(0);
  const DEBOUNCE_TIME = 5000;
  const VERIFICATION_DELAY_MS = 3000;

  const { hasCelebrated, markCourseAsCelebrated } = useCelebratedCoursesStore();

  const { completedLessons, totalLessons } = useCourseProgressStats(
    courseId,
    transformedStructure
  );

  useCourseCompletionSync(courseId, enrollment, isEnrolled);

  const CELEBRATION_AUTO_DISMISS_MS = 15000;

  const verifyCompletionWithServer = useCallback(async () => {
    const now = Date.now();
    if (
      now - lastCallRef.current < DEBOUNCE_TIME &&
      lastCallRef.current !== 0
    ) {
      return;
    }
    lastCallRef.current = now;

    try {
      setIsCheckingCompletion(true);
      const response = await getUserProgress(courseId);

      if (
        response.success &&
        response.data &&
        response.data.progressPercentage === 100 &&
        !hasCelebrated(courseId)
      ) {
        setShowCelebration(true);
        markCourseAsCelebrated(courseId);

        autoDismissTimerRef.current = setTimeout(() => {
          setShowCelebration(false);
        }, CELEBRATION_AUTO_DISMISS_MS);
      }
    } catch (error) {
      // Handle error appropriately
      if (SERVER.NODE_ENV === 'development') {
        // biome-ignore lint/suspicious/noConsole: Error logging
        console.error('Failed to verify course completion:', error);
      }
    } finally {
      setIsCheckingCompletion(false);
    }
  }, [courseId, hasCelebrated, markCourseAsCelebrated]);

  useEffect(() => {
    return () => {
      if (autoDismissTimerRef.current) {
        clearTimeout(autoDismissTimerRef.current);
      }
    };
  }, []);

  const handleCloseCelebration = useCallback(() => {
    setShowCelebration(false);

    if (autoDismissTimerRef.current) {
      clearTimeout(autoDismissTimerRef.current);
      autoDismissTimerRef.current = null;
    }
  }, []);

  const handleViewCertificate = useCallback(() => {
    setShowCelebration(false);

    if (autoDismissTimerRef.current) {
      clearTimeout(autoDismissTimerRef.current);
      autoDismissTimerRef.current = null;
    }

    router.push('/certificates');
  }, [router]);

  useEffect(() => {
    if (!isEnrolled || totalLessons === 0 || !courseId) return;

    let verificationTimer: NodeJS.Timeout | null = null;

    if (
      completedLessons === totalLessons &&
      totalLessons > 0 &&
      !hasCelebrated(courseId) &&
      !isCheckingCompletion
    ) {
      verificationTimer = setTimeout(() => {
        verifyCompletionWithServer();
      }, VERIFICATION_DELAY_MS);
    }

    return () => {
      if (verificationTimer) {
        clearTimeout(verificationTimer);
      }
    };
  }, [
    completedLessons,
    totalLessons,
    courseId,
    isEnrolled,
    hasCelebrated,
    verifyCompletionWithServer,
    isCheckingCompletion,
  ]);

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
