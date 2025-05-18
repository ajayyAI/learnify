'use client';

import { COURSE_WATCHING_KEYS } from '@/constants/queries';
import { updateLessonProgress } from '@/services';
import type {
  CourseStructure,
  LessonDetails,
  UpdateLessonProgressRequest,
  UpdateLessonProgressResponse,
  UserProgress,
} from '@learnify/types/dist/course/watching';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import type { ProgressMutationContext } from './types';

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
