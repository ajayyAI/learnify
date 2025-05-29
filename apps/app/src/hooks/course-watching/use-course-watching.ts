'use client';

import { COURSE_WATCHING_KEYS } from '@/constants/queries';
import { getCourseDetails, getCourseStructure } from '@/services';
import { ContentType, CourseAccessStatus } from '@learnify/types';
import { useQueries } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { useSyncCourseProgress } from './progress-tracking';
import { useLectureNavigation } from './use-lecture-navigation';
import { useLessonDetails } from './use-lesson-details';
import { useTransformedCourseStructure } from './use-transformed-course-structure';

export const useCourseWatching = (slug: string, initialLectureId?: string) => {
  const [structureResult, detailsResult] = useQueries({
    queries: [
      {
        queryKey: COURSE_WATCHING_KEYS.structure(slug),
        queryFn: () =>
          getCourseStructure(slug).then((res) => {
            if (!res.success || !res.data) {
              throw new Error(res.error || 'Failed to fetch course structure');
            }
            return res.data;
          }),
        staleTime: 5 * 60 * 1000,
        refetchOnMount: false,
      },
      {
        queryKey: COURSE_WATCHING_KEYS.details(slug),
        queryFn: () =>
          getCourseDetails(slug).then((res) => {
            if (!res.success || !res.data) {
              throw new Error(res.error || 'Failed to fetch course details');
            }
            return res.data;
          }),
        enabled: !!slug,
        staleTime: 5 * 60 * 1000,
        refetchOnMount: false,
      },
    ],
  });

  const structure = structureResult.data;
  const courseDetails = detailsResult.data;

  const transformedStructure = useTransformedCourseStructure(structure);

  const navigation = useLectureNavigation(slug, transformedStructure);
  const isEnrolled = structure?.accessStatus === CourseAccessStatus.ENROLLED;

  useSyncCourseProgress(
    transformedStructure,
    structure?.courseId || '',
    isEnrolled
  );

  const {
    data: currentLessonDetails,
    error: lessonError,
    isLoading: isLessonLoading,
  } = useLessonDetails(navigation.activeLectureId || initialLectureId || '', {
    enabled: !!(navigation.activeLectureId || initialLectureId),
    skipIfCompleted: true,
  });

  // Set initial lecture if needed
  useEffect(() => {
    if (initialLectureId && navigation.activeLectureId !== initialLectureId) {
      navigation.setActiveLectureId(initialLectureId);
    }
  }, [
    initialLectureId,
    navigation.activeLectureId,
    navigation.setActiveLectureId,
  ]);

  // Combine loading and error states
  const error = structureResult.error || detailsResult.error;
  const isLoading = structureResult.isLoading;

  return useMemo(
    () => ({
      courseDetails,
      structure,
      transformedStructure,
      accessStatus: structure?.accessStatus,
      error,
      isLoading,
      isDetailsLoading: detailsResult.isLoading,
      lessonDetails: currentLessonDetails,
      isLessonLoading,
      lessonError,
      contentType: currentLessonDetails?.contentType || ContentType.DOCUMENT,
      ...navigation,
      isEnrolled,
      lectureIdToUse: navigation.activeLectureId || initialLectureId,
    }),
    [
      courseDetails,
      structure,
      transformedStructure,
      error,
      isLoading,
      detailsResult.isLoading,
      currentLessonDetails,
      isLessonLoading,
      lessonError,
      navigation,
      isEnrolled,
      initialLectureId,
    ]
  );
};
