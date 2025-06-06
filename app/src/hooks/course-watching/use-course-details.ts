'use client';

import { COURSE_WATCHING_KEYS } from '@/constants/queries';
import { getCourseDetails } from '@/services';
import { useQuery } from '@tanstack/react-query';
import { CACHE_CONFIG } from './progress-tracking/constants';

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
