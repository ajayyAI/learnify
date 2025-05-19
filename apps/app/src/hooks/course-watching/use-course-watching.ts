'use client';

import { CourseAccessStatus } from '@learnify/types/dist/course/watching';
import type {
  UpdateLessonProgressRequest,
  UserProgress,
} from '@learnify/types/dist/course/watching';
import { useCallback, useEffect, useRef, useState } from 'react';
import { STORAGE_KEYS } from './constants';
import { useCourseDetails } from './use-course-details';
import { useCourseMetadata } from './use-course-metadata';
import { useCourseStructure } from './use-course-structure';
import { useLectureNavigation } from './use-lecture-navigation';
import { useLessonDetails } from './use-lesson-details';
import { useLessonProgress } from './use-lesson-progress';
import { useUserProgress } from './use-user-progress';

/**
 * Combined hook for course watching that provides all necessary data and functions
 * Uses the optimized API endpoints for better performance
 *
 * @param slug - Course slug
 * @param initialLectureId - Initial lecture ID to display
 * @returns Combined course watching data, navigation, and progress utilities
 */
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

  // Get user progress (only if enrolled)
  const isEnrolled = metadata?.accessStatus === CourseAccessStatus.ENROLLED;
  const {
    data: progress,
    error: progressError,
    isLoading: isProgressLoading,
  } = useUserProgress(metadata?.id || '', {
    enabled: !!metadata?.id && isEnrolled,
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

  // Get progress update utilities
  const { updateProgress, isUpdatingProgress } = useLessonProgress(
    slug,
    metadata?.id || ''
  );

  // Course completion celebration state
  const [showCompletionCelebration, setShowCompletionCelebration] =
    useState(false);
  const previousProgressRef = useRef<UserProgress | undefined>(undefined);
  const celebrationShownRef = useRef<boolean>(false);
  const celebrationCheckedRef = useRef<boolean>(false);

  // Handle course completion celebration
  useEffect(() => {
    // Only proceed if we have valid progress data and user is enrolled
    if (!progress || !metadata?.id || !isEnrolled) {
      return;
    }

    const courseId = metadata.id;
    const storageKey = `${STORAGE_KEYS.COMPLETION_CELEBRATION_SHOWN}_${courseId}`;

    // Check if we've already shown the celebration for this course
    if (typeof window !== 'undefined' && !celebrationCheckedRef.current) {
      const hasShownCelebration = localStorage.getItem(storageKey) === 'true';
      celebrationShownRef.current = hasShownCelebration;
      celebrationCheckedRef.current = true; // Mark as checked to avoid repeated localStorage reads
    }

    // If course is 100% complete and we haven't shown the celebration yet
    const isComplete = progress.progressPercentage === 100;

    // Only show celebration if:
    // 1. Course is complete (100% progress)
    // 2. We haven't shown the celebration yet in this session or previous sessions
    if (isComplete && !celebrationShownRef.current) {
      setShowCompletionCelebration(true);
      celebrationShownRef.current = true;

      // Save to localStorage to prevent showing again
      if (typeof window !== 'undefined') {
        localStorage.setItem(storageKey, 'true');
      }
    }

    // Update the previous progress ref
    previousProgressRef.current = progress;
  }, [progress, metadata?.id, isEnrolled]);

  // Handle closing the celebration
  const handleCloseCompletionCelebration = useCallback(() => {
    setShowCompletionCelebration(false);
  }, []);

  // Compute the effective lectureId to use for UI
  const lectureIdToUse = navigation.activeLectureId || initialLectureId;

  // Combine all errors
  const error =
    metadataError || structureError || detailsError || progressError;

  // Determine overall loading state
  const isLoading = isMetadataLoading || isStructureLoading;

  return {
    // Course data
    metadata,
    details,
    structure,
    accessStatus: metadata?.accessStatus,
    progress,
    error,
    isLoading,
    isDetailsLoading,
    isProgressLoading,

    // Current lesson data
    lessonDetails: currentLessonDetails,
    isLessonLoading,
    lessonError,

    // Course completion celebration
    showCompletionCelebration,
    handleCloseCompletionCelebration,

    // Navigation utilities
    ...navigation,

    // Progress utilities
    updateLessonProgress: useCallback(
      (lessonId: string, data: UpdateLessonProgressRequest) => {
        if (isEnrolled) {
          updateProgress({ lessonId, data });
        }
      },
      [isEnrolled, updateProgress]
    ),
    isUpdatingProgress,

    // Lecture ID management
    lectureIdToUse,
  };
};
