'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useMemo, useRef } from 'react';
import type { useTransformedCourseStructure } from './use-transformed-course-structure';

export const useLectureNavigation = (
  slug: string,
  transformedStructure?: ReturnType<
    typeof useTransformedCourseStructure
  > | null,
  currentLectureIdFromUrl?: string
) => {
  const router = useRouter();
  const navigationStateRef = useRef({
    isNavigating: false,
    lastNavigationTime: 0,
  });

  // Use URL as single source of truth
  const activeLectureId = currentLectureIdFromUrl || null;

  // Memoize navigation calculations to prevent expensive recalculations
  const navigationData = useMemo(() => {
    if (!activeLectureId || !transformedStructure) {
      return {
        currentLectureIndex: -1,
        currentLecture: null,
        previousLectureId: null,
        nextLectureId: null,
        prevLessonSummary: null,
        nextLessonSummary: null,
      };
    }

    const currentLectureIndex =
      transformedStructure.lessonMap.get(activeLectureId)?.globalIndex ?? -1;
    const currentLecture =
      transformedStructure.lessonMap.get(activeLectureId) || null;

    const prevIndex = currentLectureIndex - 1;
    const nextIndex = currentLectureIndex + 1;

    return {
      currentLectureIndex,
      currentLecture,
      previousLectureId:
        transformedStructure.flattenedLessons[prevIndex]?.id || null,
      nextLectureId:
        transformedStructure.flattenedLessons[nextIndex]?.id || null,
      prevLessonSummary:
        transformedStructure.flattenedLessons[prevIndex] || null,
      nextLessonSummary:
        transformedStructure.flattenedLessons[nextIndex] || null,
    };
  }, [activeLectureId, transformedStructure]);

  // Optimized navigation handler with minimal re-renders
  const handleLectureChange = useCallback(
    (lectureId: string) => {
      const now = Date.now();
      const state = navigationStateRef.current;
      const timeSinceLastNavigation = now - state.lastNavigationTime;

      // Early returns to prevent unnecessary work
      if (lectureId === activeLectureId) return;
      if (state.isNavigating || timeSinceLastNavigation < 300) return;

      // Update navigation state
      state.isNavigating = true;
      state.lastNavigationTime = now;

      // Perform navigation
      router.push(`/course/${slug}/lecture/${lectureId}`, { scroll: false });

      // Reset navigation state after a short delay
      setTimeout(() => {
        state.isNavigating = false;
      }, 500);
    },
    [activeLectureId, router, slug]
  );

  // Return stable object reference
  return useMemo(
    () => ({
      activeLectureId,
      setActiveLectureId: () => {
        /* No-op: URL is the source of truth */
      },
      currentLecture: navigationData.currentLecture,
      previousLectureId: navigationData.previousLectureId,
      nextLectureId: navigationData.nextLectureId,
      hasPrevious: navigationData.previousLectureId !== null,
      hasNext: navigationData.nextLectureId !== null,
      handleLectureChange,
      isNavigating: false, // Always false to prevent re-renders
      prevLessonSummary: navigationData.prevLessonSummary,
      nextLessonSummary: navigationData.nextLessonSummary,
      totalLessons: transformedStructure?.totalLessons || 0,
    }),
    [
      activeLectureId,
      navigationData,
      handleLectureChange,
      transformedStructure?.totalLessons,
    ]
  );
};
