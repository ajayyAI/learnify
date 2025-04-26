'use client';

import {
  getCourseDetails,
  getCourseMetadata,
  getCourseStructure,
  getLessonDetails,
  getUserProgress,
  updateLessonProgress,
} from '@/services';
import { useLectureStore } from '@/store/lecture';
import { toast } from '@learnify/design-system/components/ui/sonner';
import type {
  ChapterSummary,
  CourseStructure,
  LessonDetails,
  LessonSummary,
  UpdateLessonProgressRequest,
  UserProgress,
} from '@learnify/types/dist/course/watching';
import { CourseAccessStatus } from '@learnify/types/dist/course/watching';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';

// Query key factory for optimized course watching data
const COURSE_WATCHING_KEYS = {
  all: ['course-watching'] as const,
  metadata: (slug: string) =>
    [...COURSE_WATCHING_KEYS.all, 'metadata', slug] as const,
  details: (slug: string) =>
    [...COURSE_WATCHING_KEYS.all, 'details', slug] as const,
  structure: (slug: string) =>
    [...COURSE_WATCHING_KEYS.all, 'structure', slug] as const,
  lesson: (lessonId: string) =>
    [...COURSE_WATCHING_KEYS.all, 'lesson', lessonId] as const,
  progress: (courseId: string) =>
    [...COURSE_WATCHING_KEYS.all, 'progress', courseId] as const,
  lessonProgress: (lessonId: string) =>
    [...COURSE_WATCHING_KEYS.all, 'lesson-progress', lessonId] as const,
};

/**
 * Hook for fetching course metadata
 *
 * @param slug - Course slug
 * @returns Course metadata and loading state
 */
export const useCourseMetadata = (slug: string) => {
  return useQuery({
    queryKey: COURSE_WATCHING_KEYS.metadata(slug),
    queryFn: async () => {
      const response = await getCourseMetadata(slug);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to fetch course metadata');
      }
      return response.data;
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
};

/**
 * Hook for fetching detailed course information
 *
 * @param slug - Course slug
 * @param options - Query options
 * @returns Detailed course information and loading state
 */
export const useCourseDetails = (
  slug: string,
  options?: { enabled?: boolean }
) => {
  return useQuery({
    queryKey: COURSE_WATCHING_KEYS.details(slug),
    queryFn: async () => {
      const response = await getCourseDetails(slug);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to fetch course details');
      }
      return response.data;
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
    enabled: options?.enabled ?? true,
  });
};

/**
 * Hook for fetching course structure (chapters and lessons)
 *
 * @param slug - Course slug
 * @returns Course structure and loading state
 */
export const useCourseStructure = (slug: string) => {
  return useQuery({
    queryKey: COURSE_WATCHING_KEYS.structure(slug),
    queryFn: async () => {
      const response = await getCourseStructure(slug);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to fetch course structure');
      }
      return response.data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

/**
 * Hook for fetching detailed lesson information
 * Optimized to reduce unnecessary API calls and implement better caching for document lessons
 *
 * @param lessonId - Lesson ID
 * @param options - Query options
 * @returns Detailed lesson information and loading state
 */
export const useLessonDetails = (
  lessonId: string,
  options?: { enabled?: boolean; skipIfCompleted?: boolean }
) => {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: COURSE_WATCHING_KEYS.lesson(lessonId),
    queryFn: async () => {
      if (!lessonId) {
        throw new Error('Lesson ID is required to fetch lesson details');
      }

      // Check if we already have the data in cache
      const cachedData = queryClient.getQueryData<LessonDetails>(
        COURSE_WATCHING_KEYS.lesson(lessonId)
      );

      // If we have cached data for a document lesson with content already loaded
      // and the skipIfCompleted option is enabled and the lesson is completed,
      // return the cached data to avoid unnecessary API calls
      if (
        cachedData &&
        cachedData.contentType === 'DOCUMENT' &&
        cachedData.content &&
        options?.skipIfCompleted &&
        cachedData.progress?.isCompleted
      ) {
        return cachedData;
      }

      const response = await getLessonDetails(lessonId);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to fetch lesson details');
      }
      return response.data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 15 * 60 * 1000, // 15 minutes
    enabled: !!lessonId && (options?.enabled ?? true),
  });
};

/**
 * Hook for fetching user progress for a course
 *
 * @param courseId - Course ID
 * @param options - Query options
 * @returns User progress information and loading state
 */
export const useUserProgress = (
  courseId: string,
  options?: { enabled?: boolean }
) => {
  return useQuery({
    queryKey: COURSE_WATCHING_KEYS.progress(courseId),
    queryFn: async () => {
      const response = await getUserProgress(courseId);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to fetch user progress');
      }
      return response.data;
    },
    staleTime: 1 * 60 * 1000, // 1 minute
    enabled: options?.enabled ?? true,
  });
};

/**
 * Hook for navigating between lectures with optimized client-side navigation
 *
 * @param slug - Course slug
 * @param structure - Course structure from useCourseStructure
 * @returns Navigation utilities and state
 */
export const useLectureNavigation = (
  slug: string,
  structure?: CourseStructure
) => {
  const router = useRouter();
  const [activeLectureId, setActiveLectureId] = useState<string>('');
  const [isNavigating, setNavigating] = useState<boolean>(false);

  // Create a flattened array of all lessons for easier navigation
  const flattenedLectures = useMemo(() => {
    if (!structure?.chapters) return [];
    return structure.chapters.flatMap(
      (chapter: ChapterSummary) => chapter.lessons
    );
  }, [structure?.chapters]);

  // Find the current lecture's index in the flattened array
  const currentIndex = useMemo(
    () =>
      flattenedLectures.findIndex(
        (l: LessonSummary) => l.id === activeLectureId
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
  const currentLectureSummary = useMemo(
    () => flattenedLectures[currentIndex] || null,
    [flattenedLectures, currentIndex]
  );

  const prevLessonSummary = useMemo(
    () => (hasPrevious ? flattenedLectures[currentIndex - 1] : null),
    [flattenedLectures, currentIndex, hasPrevious]
  );

  const nextLessonSummary = useMemo(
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
    currentLectureSummary,
    nextLessonSummary,
    prevLessonSummary,
  };
};

/**
 * Hook for updating lesson progress with optimistic updates
 *
 * @param courseSlug - Course slug
 * @param courseId - Course ID
 * @returns Progress update mutation
 */
export const useLessonProgress = (courseSlug: string, courseId: string) => {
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
        // Track pending toggle with optimistic completion
        const store = useLectureStore.getState();
        store.startLessonProgress(lessonId);
        if (data.isCompleted !== undefined) {
          store.setOptimisticProgress(lessonId, data.isCompleted);
        }

        // Get the course structure and progress to check access status
        const structure = queryClient.getQueryData<CourseStructure>(
          COURSE_WATCHING_KEYS.structure(courseSlug)
        );

        // Only proceed with optimistic update if user is enrolled
        if (structure?.accessStatus !== CourseAccessStatus.ENROLLED) {
          return {};
        }

        // Cancel any outgoing refetches
        await queryClient.cancelQueries({
          queryKey: COURSE_WATCHING_KEYS.lesson(lessonId),
        });

        await queryClient.cancelQueries({
          queryKey: COURSE_WATCHING_KEYS.progress(courseId),
        });

        // Snapshot the previous values
        const previousLessonDetails = queryClient.getQueryData<LessonDetails>(
          COURSE_WATCHING_KEYS.lesson(lessonId)
        );

        const previousProgress = queryClient.getQueryData<UserProgress>(
          COURSE_WATCHING_KEYS.progress(courseId)
        );

        // Optimistically update lesson details
        if (previousLessonDetails) {
          queryClient.setQueryData<LessonDetails>(
            COURSE_WATCHING_KEYS.lesson(lessonId),
            (old) => {
              if (!old) return previousLessonDetails;

              return {
                ...old,
                progress: {
                  ...old.progress,
                  isCompleted:
                    data.isCompleted ?? old.progress?.isCompleted ?? false,
                  lastPosition:
                    data.lastPositionSeconds ?? old.progress?.lastPosition ?? 0,
                  progressPercentage:
                    data.progressPercentage ??
                    old.progress?.progressPercentage ??
                    0,
                  progressUpdatedAt: new Date().toISOString(),
                  timeSpentSeconds:
                    (old.progress?.timeSpentSeconds ?? 0) +
                    (data.timeSpentSeconds ?? 0),
                  watchedSeconds:
                    (old.progress?.watchedSeconds ?? 0) +
                    (data.watchedSeconds ?? 0),
                },
              };
            }
          );
        }

        // Optimistically update course structure
        if (structure) {
          queryClient.setQueryData<CourseStructure>(
            COURSE_WATCHING_KEYS.structure(courseSlug),
            (old) => {
              if (!old) return structure;

              return {
                ...old,
                chapters: old.chapters.map((chapter) => ({
                  ...chapter,
                  lessons: chapter.lessons.map((lesson) => {
                    if (lesson.id === lessonId) {
                      return {
                        ...lesson,
                        progress: {
                          isCompleted:
                            data.isCompleted ??
                            lesson.progress?.isCompleted ??
                            false,
                          progressPercentage:
                            data.progressPercentage ??
                            lesson.progress?.progressPercentage ??
                            0,
                        },
                      };
                    }
                    return lesson;
                  }),
                })),
              };
            }
          );
        }

        // Optimistically update user progress
        if (previousProgress && data.isCompleted) {
          queryClient.setQueryData<UserProgress>(
            COURSE_WATCHING_KEYS.progress(courseId),
            (old) => {
              if (!old) return previousProgress;

              const completedLessons =
                old.completedLessons + (data.isCompleted ? 1 : 0);
              const progressPercentage = Math.round(
                (completedLessons / old.totalLessons) * 100
              );

              return {
                ...old,
                completedLessons,
                progressPercentage,
                lastAccessedAt: new Date().toISOString(),
                lastLessonId: lessonId,
              };
            }
          );
        }

        return { previousLessonDetails, previousProgress };
      },
      onError: (_error, variables, context) => {
        // Revert to the previous values on error
        if (context?.previousLessonDetails) {
          queryClient.setQueryData(
            COURSE_WATCHING_KEYS.lesson(variables.lessonId),
            context.previousLessonDetails
          );
        }
        if (context?.previousProgress) {
          queryClient.setQueryData(
            COURSE_WATCHING_KEYS.progress(courseId),
            context.previousProgress
          );
        }
        // Clear pending toggle
        const store = useLectureStore.getState();
        store.finishLessonProgress(variables.lessonId);
        store.clearOptimisticProgress(variables.lessonId);
        toast.error('Failed to update progress. Please try again.');
      },
      onSuccess: (_data, variables) => {
        // Clear pending toggle
        const store = useLectureStore.getState();
        store.finishLessonProgress(variables.lessonId);
        store.clearOptimisticProgress(variables.lessonId);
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

    // Navigation utilities
    ...navigation,

    // Progress utilities
    updateLessonProgress: (
      lessonId: string,
      data: UpdateLessonProgressRequest
    ) => {
      if (isEnrolled) {
        updateProgress({ lessonId, data });
      }
    },
    isUpdatingProgress,

    // Lecture ID management
    lectureIdToUse,
  };
};
