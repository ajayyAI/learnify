'use client';

import { COURSE_WATCHING_KEYS } from '@/constants/queries';
import { getLessonDetails } from '@/services';
import type { LessonDetails } from '@learnify/types/dist/course/watching';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CACHE_CONFIG } from './progress-tracking/constants';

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
