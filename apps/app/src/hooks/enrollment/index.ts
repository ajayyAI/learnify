'use client';

import { ENROLLMENT_KEYS } from '@/constants/queries';
import type { PaginationMeta } from '@/lib/api/types';
import {
  getAllEnrollments,
  getMyEnrollments,
} from '@/services/enrollment-service';
import type { EnrolledCourseWithDetails } from '@/types';
import { type QueryKey, useQuery } from '@tanstack/react-query';

// Query keys for enrollments
const enrollmentsQueryKey: QueryKey = ENROLLMENT_KEYS.lists();
const myEnrollmentsQueryKey = (params?: Record<string, unknown>): QueryKey =>
  params
    ? [...enrollmentsQueryKey, 'my', params]
    : [...enrollmentsQueryKey, 'my'];

/**
 * Hook for fetching the current user's enrollments with course details
 * Uses the optimized API endpoint that leverages server-side authentication
 *
 * @param params - Query parameters for filtering and pagination
 * @returns Query result with enrollments data and pagination metadata
 */
export const useMyEnrollments = (params?: {
  skip?: number;
  take?: number;
  orderByField?:
    | 'enrolledAt'
    | 'lastAccessedAt'
    | 'progressPercentage'
    | 'updatedAt';
  orderByDirection?: 'asc' | 'desc';
  status?: string;
}) => {
  return useQuery<
    { enrollments: EnrolledCourseWithDetails[]; pagination: PaginationMeta },
    Error
  >({
    queryKey: myEnrollmentsQueryKey(params),
    queryFn: async () => {
      const response = await getMyEnrollments(params);

      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to fetch enrollments');
      }

      return {
        enrollments: response.data.items,
        pagination: response.data.pagination,
      };
    },
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
  });
};

export const useGetAllEnrollments = (params?: {
  skip?: number;
  take?: number;
  orderByField?:
    | 'enrolledAt'
    | 'lastAccessedAt'
    | 'progressPercentage'
    | 'updatedAt';
  orderByDirection?: 'asc' | 'desc';
  status?: string;
}) => {
  return useQuery<
    { enrollments: EnrolledCourseWithDetails[]; pagination: PaginationMeta },
    Error
  >({
    queryKey: params ? [...enrollmentsQueryKey, params] : enrollmentsQueryKey,
    queryFn: async () => {
      const response = await getAllEnrollments(params);

      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to fetch enrollments');
      }

      return {
        enrollments: response.data.items,
        pagination: response.data.pagination,
      };
    },
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
  });
};

/**
 * Prefetch key for my enrollments
 * Used for server-side data prefetching
 */
export const MY_ENROLLMENTS_PREFETCH_KEY = myEnrollmentsQueryKey;
