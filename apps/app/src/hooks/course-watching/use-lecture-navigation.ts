'use client';

import type { CourseStructure } from '@learnify/types/dist/course/watching';
import { useRouter } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';
import type { EnhancedLessonSummary } from './types';

/**
 * Hook for navigating between lectures with optimized client-side navigation
 *
 * @param slug - Course slug
 * @param structure - Course structure from useCourseStructure
 * @returns Navigation utilities and state
 */
export const useLectureNavigation = (
  slug: string,
  structure?: CourseStructure | null
) => {
  const router = useRouter();
  const [activeLectureId, setActiveLectureId] = useState<string | null>(null);
  const [isNavigating, setIsNavigating] = useState(false);

  // Find current lecture index in the flattened structure
  const flattenedLectures = useMemo((): EnhancedLessonSummary[] => {
    if (!structure?.chapters) return [];
    return structure.chapters.flatMap((chapter) =>
      chapter.lessons.map((lesson) => ({
        ...lesson,
        chapterId: chapter.id,
        chapterTitle: chapter.title,
      }))
    );
  }, [structure?.chapters]);

  // Find current lecture index
  const currentLectureIndex = useMemo(() => {
    if (!activeLectureId) return -1;
    return flattenedLectures.findIndex(
      (lesson) => lesson.id === activeLectureId
    );
  }, [flattenedLectures, activeLectureId]);

  // Determine previous and next lecture IDs
  const previousLectureId = useMemo(() => {
    if (currentLectureIndex <= 0) return null;
    return flattenedLectures[currentLectureIndex - 1]?.id || null;
  }, [currentLectureIndex, flattenedLectures]);

  const nextLectureId = useMemo(() => {
    if (
      currentLectureIndex === -1 ||
      currentLectureIndex >= flattenedLectures.length - 1
    )
      return null;
    return flattenedLectures[currentLectureIndex + 1]?.id || null;
  }, [currentLectureIndex, flattenedLectures]);

  // Get previous and next lesson summaries for UI display
  const prevLessonSummary = useMemo(() => {
    if (currentLectureIndex <= 0) return null;
    return flattenedLectures[currentLectureIndex - 1] || null;
  }, [currentLectureIndex, flattenedLectures]);

  const nextLessonSummary = useMemo(() => {
    if (
      currentLectureIndex === -1 ||
      currentLectureIndex >= flattenedLectures.length - 1
    )
      return null;
    return flattenedLectures[currentLectureIndex + 1] || null;
  }, [currentLectureIndex, flattenedLectures]);

  // Handle lecture change with optimized navigation
  const handleLectureChange = useCallback(
    (lectureId: string) => {
      if (lectureId === activeLectureId) return;

      setIsNavigating(true);
      setActiveLectureId(lectureId);

      // Update URL without full page reload
      router.push(`/course/${slug}/lecture/${lectureId}`, { scroll: false });

      // Reset navigation state after a short delay
      setTimeout(() => {
        setIsNavigating(false);
      }, 300);
    },
    [activeLectureId, router, slug]
  );

  return {
    activeLectureId,
    setActiveLectureId,
    previousLectureId,
    nextLectureId,
    hasPrevious: !!previousLectureId,
    hasNext: !!nextLectureId,
    handleLectureChange,
    isNavigating,
    prevLessonSummary,
    nextLessonSummary,
    flattenedLectures,
  };
};
