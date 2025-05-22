'use client';

import { COURSE_WATCHING_KEYS } from '@/constants/queries';
import { getCourseMetadata } from '@/services';
import { useQuery } from '@tanstack/react-query';
import { CACHE_CONFIG } from './progress-tracking/constants';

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
