'use client';

import { COURSE_WATCHING_KEYS } from '@/constants/queries';
import { getUserProgress } from '@/services';
import { useQuery } from '@tanstack/react-query';
import { CACHE_CONFIG } from './progress-tracking/constants';

/**
 * Hook for fetching user progress for a course
 *
 * @param courseId - Course ID
 * @param options - Query options
 * @returns User progress information and loading state
 */
export const useUserCourseProgress = (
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
