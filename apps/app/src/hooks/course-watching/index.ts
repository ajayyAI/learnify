'use client';

import {
  getCourseWatchingData,
  updateLessonProgress,
} from '@/services/course-watching-service';
import { toast } from '@learnify/design-system/components/ui/sonner';
import type {
  ChapterWithAccessControl,
  CourseWatchingResponse,
  LessonWithAccessControl,
  UpdateLessonProgressRequest,
} from '@learnify/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';

// Query key factory for course watching data
const COURSE_WATCHING_KEYS = {
  all: ['course-watching'] as const,
  detail: (slug: string) => [...COURSE_WATCHING_KEYS.all, slug] as const,
  progress: (lessonId: string) =>
    [...COURSE_WATCHING_KEYS.all, 'progress', lessonId] as const,
};

/**
 * Hook for fetching and managing course watching data
 * All access control and progress calculations are performed server-side
 *
 * @param slug - Course slug
 * @returns Course watching data and state
 */
export const useCourseWatching = (slug: string) => {
  const {
    data: watchingData,
    error: watchingError,
    isLoading: isWatchingLoading,
    refetch,
  } = useQuery({
    queryKey: COURSE_WATCHING_KEYS.detail(slug),
    queryFn: async () => {
      const response = await getCourseWatchingData(slug);
      if (!response.success || !response.data) {
        throw new Error(
          response.error || 'Failed to fetch course watching data'
        );
      }
      return response.data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });

  return {
    watchingData,
    watchingError,
    isWatchingLoading,
    refetchWatchingData: refetch,
  };
};

/**
 * Hook for navigating between lectures with optimized client-side navigation
 *
 * @param slug - Course slug
 * @param watchingData - Course watching data from useCourseWatching
 * @returns Navigation utilities and state
 */
export const useLectureNavigation = (
  slug: string,
  watchingData?: CourseWatchingResponse
) => {
  const router = useRouter();
  const [activeLectureId, setActiveLectureId] = useState<string>('');
  const [isNavigating, setNavigating] = useState<boolean>(false);

  // Create a flattened array of all lessons for easier navigation
  const flattenedLectures = useMemo(() => {
    if (!watchingData?.chapters) return [];
    return watchingData.chapters.flatMap(
      (chapter: ChapterWithAccessControl) => chapter.lessons
    );
  }, [watchingData?.chapters]);

  // Find the current lecture's index in the flattened array
  const currentIndex = useMemo(
    () =>
      flattenedLectures.findIndex(
        (l: LessonWithAccessControl) => l.id === activeLectureId
      ),
    [flattenedLectures, activeLectureId]
  );

  // Determine if there are previous or next lectures available
  const hasPrevious = currentIndex > 0;
  const hasNext =
    currentIndex > -1 && currentIndex < flattenedLectures.length - 1;

  // Get the IDs of the previous and next lectures
  const previousLectureId = hasPrevious
    ? flattenedLectures[currentIndex - 1].id
    : undefined;
  const nextLectureId = hasNext
    ? flattenedLectures[currentIndex + 1].id
    : undefined;

  // Get the current, previous, and next lecture data
  const currentLecture = useMemo(
    () => flattenedLectures[currentIndex] || null,
    [flattenedLectures, currentIndex]
  );

  const prevLessonData = useMemo(
    () => (hasPrevious ? flattenedLectures[currentIndex - 1] : null),
    [flattenedLectures, currentIndex, hasPrevious]
  );

  const nextLessonData = useMemo(
    () => (hasNext ? flattenedLectures[currentIndex + 1] : null),
    [flattenedLectures, currentIndex, hasNext]
  );

  /**
   * Handle lecture change with optimized client-side navigation
   * @param newLectureId - ID of the lecture to navigate to
   */
  const handleLectureChange = useCallback(
    (newLectureId: string) => {
      if (newLectureId === activeLectureId || isNavigating) return;

      try {
        // Set navigation state to show loading indicators
        setNavigating(true);

        // Update the active lecture ID
        setActiveLectureId(newLectureId);

        // Use shallow routing to update the URL without full page reload
        const newUrl = `/course/${slug}/lecture/${newLectureId}`;
        router.push(newUrl, { scroll: false });
      } catch (_error) {
        // Reset navigation state on error
        setNavigating(false);
        setActiveLectureId(activeLectureId); // Revert to previous lecture ID
      } finally {
        // Reset navigation state
        setNavigating(false);
      }
    },
    [activeLectureId, isNavigating, router, slug]
  );

  return {
    activeLectureId,
    setActiveLectureId,
    previousLectureId,
    nextLectureId,
    hasPrevious,
    hasNext,
    handleLectureChange,
    isNavigating,
    currentLecture,
    nextLessonData,
    prevLessonData,
  };
};

/**
 * Hook for updating lesson progress with optimistic updates
 *
 * @param slug - Course slug
 * @returns Progress update mutation
 */
export const useLessonProgress = (slug: string) => {
  const queryClient = useQueryClient();

  const { mutate: updateProgress, isPending: isUpdatingProgress } = useMutation(
    {
      mutationFn: async ({
        lessonId,
        data,
      }: {
        lessonId: string;
        data: UpdateLessonProgressRequest;
      }) => {
        const response = await updateLessonProgress(lessonId, data);
        if (!response.success || !response.data) {
          throw new Error(response.error || 'Failed to update lesson progress');
        }
        return response.data;
      },
      onMutate: async ({ lessonId, data }) => {
        // Cancel any outgoing refetches
        await queryClient.cancelQueries({
          queryKey: COURSE_WATCHING_KEYS.detail(slug),
        });

        // Snapshot the previous value
        const previousData = queryClient.getQueryData<CourseWatchingResponse>(
          COURSE_WATCHING_KEYS.detail(slug)
        );

        // Optimistically update the cache
        if (previousData) {
          queryClient.setQueryData<CourseWatchingResponse>(
            COURSE_WATCHING_KEYS.detail(slug),
            (old) => {
              if (!old) return previousData;

              // Create a deep copy to avoid mutating the cache directly
              const newData = JSON.parse(
                JSON.stringify(old)
              ) as CourseWatchingResponse;

              // Update the lesson progress in the chapters
              newData.chapters = newData.chapters.map(
                (chapter: ChapterWithAccessControl) => ({
                  ...chapter,
                  lessons: chapter.lessons.map(
                    (lesson: LessonWithAccessControl) => {
                      if (lesson.id === lessonId) {
                        return {
                          ...lesson,
                          progress: {
                            ...lesson.progress,
                            isCompleted:
                              data.isCompleted ??
                              lesson.progress?.isCompleted ??
                              false,
                            lastPosition:
                              data.lastPositionSeconds ??
                              lesson.progress?.lastPosition ??
                              0,
                            progressPercentage:
                              data.progressPercentage ??
                              lesson.progress?.progressPercentage ??
                              0,
                            progressUpdatedAt: new Date().toISOString(),
                            timeSpentSeconds:
                              (lesson.progress?.timeSpentSeconds ?? 0) +
                              (data.timeSpentSeconds ?? 0),
                            watchedSeconds:
                              (lesson.progress?.watchedSeconds ?? 0) +
                              (data.watchedSeconds ?? 0),
                          },
                        };
                      }
                      return lesson;
                    }
                  ),
                })
              );

              // Update overall progress if needed
              if (data.isCompleted && newData.progress) {
                const totalLessons = newData.progress.totalLessons;
                const completedLessons = newData.progress.completedLessons + 1;
                const progressPercentage = Math.round(
                  (completedLessons / totalLessons) * 100
                );

                newData.progress = {
                  ...newData.progress,
                  completedLessons,
                  progressPercentage,
                  lastAccessedAt: new Date().toISOString(),
                };

                if (newData.enrollment) {
                  newData.enrollment.progressPercentage = progressPercentage;
                  newData.enrollment.lastAccessedAt = new Date().toISOString();
                }
              }

              return newData;
            }
          );
        }

        return { previousData };
      },
      onError: (_error, _variables, context) => {
        // Revert to the previous value on error
        if (context?.previousData) {
          queryClient.setQueryData(
            COURSE_WATCHING_KEYS.detail(slug),
            context.previousData
          );
        }
        toast.error('Failed to update progress. Please try again.');
      },
      onSettled: () => {
        // Refetch to ensure data consistency
        queryClient.invalidateQueries({
          queryKey: COURSE_WATCHING_KEYS.detail(slug),
        });
      },
    }
  );

  return {
    updateProgress,
    isUpdatingProgress,
  };
};

/**
 * Combined hook for course watching that provides all necessary data and functions
 *
 * @param slug - Course slug
 * @param initialLectureId - Initial lecture ID to display
 * @returns Combined course watching data, navigation, and progress utilities
 */
export const useCourseWatchingExperience = (
  slug: string,
  initialLectureId?: string
) => {
  // Get course watching data
  const {
    watchingData,
    watchingError,
    isWatchingLoading,
    refetchWatchingData,
  } = useCourseWatching(slug);

  // Get navigation utilities
  const navigation = useLectureNavigation(slug, watchingData);

  // Initialize active lecture ID if not set and initialLectureId is provided
  useEffect(() => {
    if (!navigation.activeLectureId && initialLectureId) {
      navigation.setActiveLectureId(initialLectureId);
    }
  }, [navigation, initialLectureId]);

  // Get progress update utilities
  const { updateProgress, isUpdatingProgress } = useLessonProgress(slug);

  // Get the current lesson data
  const currentLessonData = useMemo(() => {
    if (!navigation.activeLectureId || !watchingData) return null;

    // Find the lesson in the flattened array
    return (
      watchingData.chapters
        .flatMap((chapter) => chapter.lessons)
        .find((lesson) => lesson.id === navigation.activeLectureId) || null
    );
  }, [navigation.activeLectureId, watchingData]);

  // Compute the effective lectureId to use for UI
  const lectureIdToUse = navigation.activeLectureId || initialLectureId;

  return {
    // Course data
    course: watchingData?.course,
    chapters: watchingData?.chapters,
    accessStatus: watchingData?.accessStatus,
    enrollment: watchingData?.enrollment,
    progress: watchingData?.progress,
    courseError: watchingError,
    isCourseLoading: isWatchingLoading,
    refetchCourse: refetchWatchingData,

    // Current lesson data
    lessonData: currentLessonData,
    isLessonLoading: isWatchingLoading && !!lectureIdToUse,
    lessonError: watchingError,

    // Navigation utilities
    ...navigation,

    // Progress utilities
    updateLessonProgress: (
      lessonId: string,
      data: UpdateLessonProgressRequest
    ) => updateProgress({ lessonId, data }),
    isUpdatingProgress,

    // Lecture ID management
    lectureIdToUse,
  };
};
