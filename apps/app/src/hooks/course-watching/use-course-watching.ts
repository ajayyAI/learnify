'use client';

import { ContentType, CourseAccessStatus } from '@learnify/types';
import { useEffect } from 'react';
import { useCourseDetails } from './use-course-details';
import { useCourseMetadata } from './use-course-metadata';
import { useCourseProgress } from './use-course-progress';
import { useCourseStructure } from './use-course-structure';
import { useLectureNavigation } from './use-lecture-navigation';
import { useLessonDetails } from './use-lesson-details';

export const useCourseWatching = (slug: string, initialLectureId?: string) => {
  // Get course metadata (lightweight)
  const {
    data: metadata,
    error: metadataError,
    isLoading: isMetadataLoading,
  } = useCourseMetadata(slug);

  // Get course structure (chapters and lessons)
  const {
    data: structure,
    error: structureError,
    isLoading: isStructureLoading,
  } = useCourseStructure(slug);

  // Get course details (only if needed)
  const {
    data: details,
    error: detailsError,
    isLoading: isDetailsLoading,
  } = useCourseDetails(slug, { enabled: !!metadata });

  // Get navigation utilities
  const navigation = useLectureNavigation(slug, structure);

  // Initialize active lecture ID if not set and initialLectureId is provided
  useEffect(() => {
    if (!navigation.activeLectureId && initialLectureId) {
      navigation.setActiveLectureId(initialLectureId);
    }
  }, [navigation, initialLectureId]);

  // Determine if user is enrolled
  const isEnrolled = metadata?.accessStatus === CourseAccessStatus.ENROLLED;

  // Handle progress and celebration state
  const {
    progress: userProgress,
    showCompletionCelebration,
    handleCloseCelebration,
    isLoading: isProgressLoading,
    error: progressError,
  } = useCourseProgress({
    courseId: metadata?.id,
    isEnrolled,
  });

  // Get current lesson details
  const {
    data: currentLessonDetails,
    error: lessonError,
    isLoading: isLessonLoading,
  } = useLessonDetails(navigation.activeLectureId || initialLectureId || '', {
    enabled: !!(navigation.activeLectureId || initialLectureId),
    skipIfCompleted: true,
  });

  // Combine all errors
  const error =
    metadataError || structureError || detailsError || progressError;

  // Determine overall loading state
  const isLoading = isMetadataLoading || isStructureLoading;

  // Get content type from current lesson details
  const contentType = currentLessonDetails?.contentType || ContentType.DOCUMENT;

  return {
    // Course data
    metadata,
    details,
    structure,
    accessStatus: metadata?.accessStatus,
    progress: userProgress,
    error,
    isLoading,
    isDetailsLoading,
    isProgressLoading,

    // Current lesson data
    lessonDetails: currentLessonDetails,
    isLessonLoading,
    lessonError,
    contentType,

    // Course completion celebration
    showCompletionCelebration,
    handleCloseCelebration,

    // Navigation utilities
    ...navigation,

    // Enrollment status
    isEnrolled,

    // Lecture ID management
    lectureIdToUse: navigation.activeLectureId || initialLectureId,
  };
};
