'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';
import type { useTransformedCourseStructure } from './use-transformed-course-structure';

export const useLectureNavigation = (
  slug: string,
  transformedStructure?: ReturnType<typeof useTransformedCourseStructure> | null
) => {
  const router = useRouter();
  const [activeLectureId, setActiveLectureId] = useState<string | null>(null);
  const [isNavigating, setIsNavigating] = useState(false);

  const currentLectureIndex = useMemo(() => {
    if (!activeLectureId || !transformedStructure) return -1;
    return (
      transformedStructure.lessonMap.get(activeLectureId)?.globalIndex ?? -1
    );
  }, [activeLectureId, transformedStructure]);

  const currentLecture = useMemo(() => {
    if (!activeLectureId || !transformedStructure) return null;
    return transformedStructure.lessonMap.get(activeLectureId) || null;
  }, [activeLectureId, transformedStructure]);

  const {
    previousLectureId,
    nextLectureId,
    prevLessonSummary,
    nextLessonSummary,
  } = useMemo(() => {
    if (!transformedStructure) {
      return {
        previousLectureId: null,
        nextLectureId: null,
        prevLessonSummary: null,
        nextLessonSummary: null,
      };
    }

    const currentIndex = currentLectureIndex;
    const prevIndex = currentIndex - 1;
    const nextIndex = currentIndex + 1;

    return {
      previousLectureId:
        transformedStructure.flattenedLessons[prevIndex]?.id || null,
      nextLectureId:
        transformedStructure.flattenedLessons[nextIndex]?.id || null,
      prevLessonSummary:
        transformedStructure.flattenedLessons[prevIndex] || null,
      nextLessonSummary:
        transformedStructure.flattenedLessons[nextIndex] || null,
    };
  }, [currentLectureIndex, transformedStructure]);

  const handleLectureChange = useCallback(
    (lectureId: string) => {
      if (lectureId === activeLectureId) return;

      setIsNavigating(true);
      setActiveLectureId(lectureId);
      router.push(`/course/${slug}/lecture/${lectureId}`, { scroll: false });

      setTimeout(() => setIsNavigating(false), 300);
    },
    [activeLectureId, router, slug]
  );

  return useMemo(
    () => ({
      activeLectureId,
      setActiveLectureId,
      currentLecture,
      previousLectureId,
      nextLectureId,
      hasPrevious: previousLectureId !== null,
      hasNext: nextLectureId !== null,
      handleLectureChange,
      isNavigating,
      prevLessonSummary,
      nextLessonSummary,
      totalLessons: transformedStructure?.totalLessons || 0,
    }),
    [
      activeLectureId,
      currentLecture,
      previousLectureId,
      nextLectureId,
      handleLectureChange,
      isNavigating,
      prevLessonSummary,
      nextLessonSummary,
      transformedStructure,
    ]
  );
};
