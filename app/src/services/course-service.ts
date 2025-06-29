import { apiClient } from '@/lib/api/api-client';
import type {
  ApiClientResponse,
  TransformedPaginatedResponse,
} from '@/lib/api/types';
import type { CourseQueryParams } from '@/types';
import type { Course, TransformedCourse } from '@/types';
import { unstable_cache } from 'next/cache';
import { COURSE_BASE_PATH } from './constants';

// Type aliases for immutability, consistent with the category service
type ReadonlyCourse = Readonly<Course>;

/**
 * Retrieves all courses with pagination
 * @param params - Pagination parameters
 * @returns Paginated list of courses
 */
export const getAllCourses = async (
  params?: CourseQueryParams
): Promise<ApiClientResponse<TransformedPaginatedResponse<ReadonlyCourse>>> => {
  // Create a cache key based on the query parameters
  const cacheKey = `all-courses-${JSON.stringify(params || {})}`;

  const fetchCourses = async () => {
    try {
      const response = await apiClient<{
        items: ReadonlyCourse[];
        meta: {
          pagination: TransformedPaginatedResponse<ReadonlyCourse>['pagination'];
        };
      }>(COURSE_BASE_PATH, {
        params,
        // Use force-cache for Next.js fetch caching when on the server
        cache: typeof window === 'undefined' ? 'force-cache' : 'no-store',
      });

      if (response.data) {
        return {
          data: {
            items: response.data?.items,
            pagination: response.data?.meta?.pagination,
          },
          error: null,
          status: response.status,
          success: true,
        } as ApiClientResponse<TransformedPaginatedResponse<ReadonlyCourse>>;
      }

      return {
        data: null,
        error: response.error,
        status: response.status,
        success: false,
      } as ApiClientResponse<TransformedPaginatedResponse<ReadonlyCourse>>;
    } catch (error) {
      return {
        data: null,
        error:
          error instanceof Error ? error.message : 'Failed to fetch courses',
        status: 500,
        success: false,
      } as ApiClientResponse<TransformedPaginatedResponse<ReadonlyCourse>>;
    }
  };

  // On the client we cannot use `unstable_cache` (server-only). Simply run the fetch.
  if (typeof window !== 'undefined') {
    return await fetchCourses();
  }

  // On the server we keep the cached version for performance.
  const cachedFetch = unstable_cache(fetchCourses, [cacheKey], {
    // Cache for 5 minutes (300 seconds)
    revalidate: 300,
    tags: ['courses'],
  });

  return await cachedFetch();
};

/**
 * Gets a course by its slug
 * @param slug - Course slug
 * @param options - Options for including relations and watching mode
 * @param requestOptions - Additional request options like headers
 * @returns Course data
 */
export const getCourseBySlug = async (
  slug: string,
  { includeRelations = false }: { includeRelations?: boolean } = {},
  requestOptions?: { headers?: Record<string, string> }
): Promise<ApiClientResponse<Course | TransformedCourse>> => {
  // Cache key includes all parameters that affect the result
  const cacheKey = `course-by-slug-${slug}-${includeRelations}`;

  const fetchCourse = async () => {
    return await apiClient<Course | TransformedCourse>(
      `${COURSE_BASE_PATH}/slug/${slug}`,
      {
        params: {
          includeRelations,
        },
        headers: requestOptions?.headers,
        // Use force-cache for Next.js fetch caching when on the server
        cache: typeof window === 'undefined' ? 'force-cache' : 'no-store',
      }
    );
  };

  // On the client we cannot use `unstable_cache` (server-only). Simply run the fetch.
  if (typeof window !== 'undefined') {
    return await fetchCourse();
  }

  // On the server we keep the cached version for performance.
  const cachedFetch = unstable_cache(fetchCourse, [cacheKey], {
    // Cache for 5 minutes (300 seconds)
    revalidate: 300,
    // Tags for cache invalidation
    tags: [`course-${slug}`, 'courses'],
  });

  return await cachedFetch();
};

/**
 * Gets the enrollment status for a course
 * @param courseId - Course ID
 * @param requestOptions - Optional request options including headers
 * @returns Enrollment status for the authenticated user
 */
export const getCourseEnrollmentStatus = async (
  courseId: string,
  requestOptions?: { headers?: Record<string, string> }
): Promise<ApiClientResponse<{ accessStatus: string }>> => {
  // Skip if no courseId is provided
  if (!courseId) {
    return {
      success: false,
      data: null,
      error: 'Course ID is required',
      status: 400,
    };
  }

  // This is not cached as it's user-specific and should always be fresh
  return await apiClient<{ accessStatus: string }>(
    `${COURSE_BASE_PATH}/${courseId}/enrollment-status`,
    {
      // Use no-store to ensure we always get fresh data
      cache: 'no-store',
      headers: requestOptions?.headers,
    }
  );
};
