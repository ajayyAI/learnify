'use client';

import { COURSE_WATCHING_KEYS } from '@/constants/queries';
import { getCourseStructure } from '@/services';
import { useQuery } from '@tanstack/react-query';
import { CACHE_CONFIG } from './progress-tracking/constants';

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
