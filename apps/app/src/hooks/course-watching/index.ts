'use client';

import { COURSE_WATCHING_KEYS } from '@/constants/queries';
import {
  getCourseDetails,
  getCourseMetadata,
  getCourseStructure,
  getLessonDetails,
  getUserProgress,
  updateLessonProgress,
} from '@/services';
import type {
  CourseStructure,
  LessonDetails,
  UpdateLessonProgressRequest,
  UpdateLessonProgressResponse,
  UserProgress,
} from '@learnify/types/dist/course/watching';
import { CourseAccessStatus } from '@learnify/types/dist/course/watching';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

// Cache configuration constants
const CACHE_CONFIG = {
  // Stale times
  METADATA_STALE_TIME: 10 * 60 * 1000, // 10 minutes
  STRUCTURE_STALE_TIME: 5 * 60 * 1000, // 5 minutes
  LESSON_STALE_TIME: 5 * 60 * 1000, // 5 minutes
  PROGRESS_STALE_TIME: 1 * 60 * 1000, // 1 minute

  // Progress update debounce
  PROGRESS_UPDATE_DEBOUNCE: 2000, // 2 seconds
};

// Local storage keys
const STORAGE_KEYS = {
  COMPLETION_CELEBRATION_SHOWN: 'learnify_course_completion_shown', // Format: courseId_userId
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
    staleTime: CACHE_CONFIG.METADATA_STALE_TIME,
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
    staleTime: CACHE_CONFIG.METADATA_STALE_TIME,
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
    staleTime: CACHE_CONFIG.STRUCTURE_STALE_TIME,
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
    staleTime: CACHE_CONFIG.LESSON_STALE_TIME,
    enabled: (options?.enabled ?? true) && !!lessonId,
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
      if (!courseId) {
        throw new Error('Course ID is required to fetch user progress');
      }
      const response = await getUserProgress(courseId);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to fetch user progress');
      }
      return response.data;
    },
    staleTime: CACHE_CONFIG.PROGRESS_STALE_TIME,
    enabled: (options?.enabled ?? true) && !!courseId,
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
  structure?: CourseStructure | null
) => {
  const router = useRouter();
  const [activeLectureId, setActiveLectureId] = useState<string | null>(null);
  const [isNavigating, setIsNavigating] = useState(false);

  // Find current lecture index in the flattened structure
  const flattenedLectures = useMemo(() => {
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

/**
 * Type for the context used in optimistic updates
 */
interface ProgressMutationContext {
  previousLesson?: LessonDetails;
  previousStructure?: CourseStructure;
  previousProgress?: UserProgress;
}

/**
 * Simplified hook for toggling lesson completion
 * Uses optimistic updates and proper cache invalidation
 *
 * @param courseSlug - Course slug
 * @param courseId - Course ID
 * @returns Progress update mutation
 */
export const useLessonProgress = (courseSlug: string, courseId: string) => {
  const queryClient = useQueryClient();

  // Debounce configuration for API calls
  const DEBOUNCE_DELAY = 300; // milliseconds

  // Keep track of pending optimistic updates
  const pendingUpdatesRef = useRef<Record<string, boolean>>({});

  // Track if we've initialized the cache
  const isCacheInitializedRef = useRef<boolean>(false);

  // Initialize cache reference when structure data is available
  useEffect(() => {
    const structureData = queryClient.getQueryData<CourseStructure>(
      COURSE_WATCHING_KEYS.structure(courseSlug)
    );

    if (structureData && !isCacheInitializedRef.current) {
      isCacheInitializedRef.current = true;
    }
  }, [courseSlug, queryClient]);

  const { mutate: updateProgress, isPending: isUpdatingProgress } = useMutation<
    UpdateLessonProgressResponse,
    Error,
    { lessonId: string; data: UpdateLessonProgressRequest },
    ProgressMutationContext
  >({
    // Use a debounced mutation function to prevent rapid API calls
    mutationFn: async ({ lessonId, data }) => {
      // Mark this update as pending
      pendingUpdatesRef.current[lessonId] = true;

      try {
        // Perform the API call
        const response = await updateLessonProgress(lessonId, data);
        if (!response.success || !response.data) {
          throw new Error(
            response.error || `Failed to update progress for lesson ${lessonId}`
          );
        }
        return response.data;
      } finally {
        // Clear the pending status regardless of success/failure
        delete pendingUpdatesRef.current[lessonId];
      }
    },
    // Optimistic update - happens immediately in the UI
    onMutate: async ({ lessonId, data }) => {
      // Wait for cache initialization if needed
      if (!isCacheInitializedRef.current) {
        // Force a synchronous query fetch if cache isn't initialized yet
        try {
          await queryClient.fetchQuery({
            queryKey: COURSE_WATCHING_KEYS.structure(courseSlug),
            staleTime: 0,
          });
          isCacheInitializedRef.current = true;
        } catch (error) {
          // biome-ignore lint/suspicious/noConsole: <explanation>
          console.error('Failed to initialize cache:', error);
        }
      }

      // Cancel any outgoing refetches to avoid overwriting our optimistic update
      await Promise.all([
        queryClient.cancelQueries({
          queryKey: COURSE_WATCHING_KEYS.lesson(lessonId),
        }),
        queryClient.cancelQueries({
          queryKey: COURSE_WATCHING_KEYS.structure(courseSlug),
        }),
        queryClient.cancelQueries({
          queryKey: COURSE_WATCHING_KEYS.progress(courseId),
        }),
      ]);

      // Snapshot the previous values for potential rollback
      const previousLesson = queryClient.getQueryData<LessonDetails>(
        COURSE_WATCHING_KEYS.lesson(lessonId)
      );

      const previousStructure = queryClient.getQueryData<CourseStructure>(
        COURSE_WATCHING_KEYS.structure(courseSlug)
      );

      const previousProgress = queryClient.getQueryData<UserProgress>(
        COURSE_WATCHING_KEYS.progress(courseId)
      );

      // Update lesson details in cache
      if (previousLesson) {
        queryClient.setQueryData(COURSE_WATCHING_KEYS.lesson(lessonId), {
          ...previousLesson,
          progress: {
            ...(previousLesson.progress || {}),
            isCompleted: data.isCompleted,
          },
        });
      }

      // Update course structure in cache (for sidebar)
      if (previousStructure) {
        queryClient.setQueryData(COURSE_WATCHING_KEYS.structure(courseSlug), {
          ...previousStructure,
          chapters: previousStructure.chapters.map((c) => ({
            ...c,
            lessons: c.lessons.map((l) =>
              l.id === lessonId
                ? {
                    ...l,
                    progress: {
                      ...(l.progress || {}),
                      isCompleted: data.isCompleted,
                    },
                  }
                : l
            ),
          })),
        });

        // Force a cache update notification to trigger re-renders
        setTimeout(() => {
          queryClient.invalidateQueries({
            queryKey: COURSE_WATCHING_KEYS.structure(courseSlug),
            exact: true,
            refetchType: 'none', // Don't actually refetch, just invalidate
          });
        }, 0);
      }

      // Update overall progress in cache
      if (previousProgress) {
        const delta = data.isCompleted ? 1 : -1;
        const completedLessons = previousProgress.completedLessons + delta;
        queryClient.setQueryData(COURSE_WATCHING_KEYS.progress(courseId), {
          ...previousProgress,
          completedLessons,
          progressPercentage: Math.round(
            (completedLessons / previousProgress.totalLessons) * 100
          ),
        });
      }

      return { previousLesson, previousStructure, previousProgress };
    },
    // Handle errors by rolling back to previous state
    onError: (_error, variables, context) => {
      const { lessonId } = variables;

      // Revert optimistic updates on error
      if (context?.previousLesson) {
        queryClient.setQueryData(
          COURSE_WATCHING_KEYS.lesson(lessonId),
          context.previousLesson
        );
      }
      if (context?.previousStructure) {
        queryClient.setQueryData(
          COURSE_WATCHING_KEYS.structure(courseSlug),
          context.previousStructure
        );
      }
      if (context?.previousProgress) {
        queryClient.setQueryData(
          COURSE_WATCHING_KEYS.progress(courseId),
          context.previousProgress
        );
      }
    },
    // After mutation settles (success or error), do a background refetch
    onSettled: (_data, _error, { lessonId }) => {
      // Use a delayed background refetch to avoid UI flicker
      // This ensures the optimistic update stays visible while data is refreshed
      setTimeout(() => {
        // Only refetch if there are no pending updates for this lesson
        if (!pendingUpdatesRef.current[lessonId]) {
          // Use background refetches that don't affect UI until complete
          queryClient.refetchQueries({
            queryKey: COURSE_WATCHING_KEYS.lesson(lessonId),
            type: 'inactive', // Only refetch if query is not being observed
          });

          queryClient.refetchQueries({
            queryKey: COURSE_WATCHING_KEYS.structure(courseSlug),
            type: 'inactive',
          });

          queryClient.refetchQueries({
            queryKey: COURSE_WATCHING_KEYS.progress(courseId),
            type: 'inactive',
          });
        }
      }, DEBOUNCE_DELAY);
    },
  });

  return { updateProgress, isUpdatingProgress };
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

  // Course completion celebration state
  const [showCompletionCelebration, setShowCompletionCelebration] =
    useState(false);
  const previousProgressRef = useRef<UserProgress | null>(null);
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
    // Note: We've simplified the logic to ensure it works reliably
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
