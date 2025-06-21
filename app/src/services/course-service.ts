import type { CourseCreateFormValues } from '@/app/(admin)/dashboard/courses/_components/forms/schema';
import type { CourseFormData } from '@/app/(admin)/dashboard/courses/edit/[courseId]/_components/schema';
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
type ReadonlyCourseFormValues = Readonly<CourseCreateFormValues>;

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

  return await unstable_cache(
    async () => {
      try {
        const response = await apiClient<{
          items: ReadonlyCourse[];
          meta: {
            pagination: TransformedPaginatedResponse<ReadonlyCourse>['pagination'];
          };
        }>(COURSE_BASE_PATH, {
          params,
          // Use force-cache for Next.js fetch caching
          cache: 'force-cache',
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
          };
        }

        return {
          data: null,
          error: response.error,
          status: response.status,
          success: false,
        };
      } catch (error) {
        return {
          data: null,
          error:
            error instanceof Error ? error.message : 'Failed to fetch courses',
          status: 500,
          success: false,
        };
      }
    },
    [cacheKey],
    {
      // Cache for 5 minutes (300 seconds)
      revalidate: 300,
      // Tag for cache invalidation
      tags: ['courses'],
    }
  )();
};

/**
 * Retrieves all courses with pagination
 * @param params - Pagination parameters
 * @returns Paginated list of courses
 */
export const getCoursesAdmin = async (
  params?: CourseQueryParams
): Promise<ApiClientResponse<TransformedPaginatedResponse<ReadonlyCourse>>> => {
  try {
    const response = await apiClient<{
      items: ReadonlyCourse[];
      meta: {
        pagination: TransformedPaginatedResponse<ReadonlyCourse>['pagination'];
      };
    }>(COURSE_BASE_PATH, {
      params,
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
      };
    }

    return {
      data: null,
      error: response.error,
      status: response.status,
      success: false,
    };
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Failed to fetch courses',
      status: 500,
      success: false,
    };
  }
};

/**
 * Gets a course by its ID
 * @param id - Course ID
 * @param includeRelations - Whether to include relations
 * @returns Course data
 */
export const getCourseById = async (
  id: string,
  { includeRelations = false }: { includeRelations?: boolean }
): Promise<ApiClientResponse<ReadonlyCourse>> => {
  return await apiClient<ReadonlyCourse>(`${COURSE_BASE_PATH}/${id}`, {
    params: {
      includeRelations,
    },
  });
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
  // Use unstable_cache to cache the result with a tag for invalidation
  return await unstable_cache(
    async () => {
      return await apiClient<Course | TransformedCourse>(
        `${COURSE_BASE_PATH}/slug/${slug}`,
        {
          params: {
            includeRelations,
          },
          headers: requestOptions?.headers,
          // Use force-cache for Next.js fetch caching
          cache: 'force-cache',
        }
      );
    },
    // Cache key includes all parameters that affect the result
    [`course-by-slug-${slug}-${includeRelations}`],
    {
      // Cache for 5 minutes (300 seconds)
      revalidate: 300,
      // Tags for cache invalidation
      tags: [`course-${slug}`, 'courses'],
    }
  )();
};

/**
 * Creates a new course
 * @param data - Course creation data
 * @returns Created course
 */
export const createCourse = async (
  data: Pick<
    ReadonlyCourseFormValues,
    'title' | 'categoryId' | 'subtitle' | 'level'
  >
): Promise<ApiClientResponse<ReadonlyCourse>> => {
  // For mutations, we use no-store to ensure we're not using cached data
  const response = await apiClient<ReadonlyCourse>(COURSE_BASE_PATH, {
    method: 'POST',
    body: data,
    cache: 'no-store',
  });

  // Invalidate the courses cache tag after creating a new course
  // This would be implemented when Next.js provides an API for this
  // Currently, we would use revalidatePath or revalidateTag in a route handler

  return response;
};

/**
 * Updates an existing course
 * @param id - Course ID
 * @param data - Course update data
 * @returns Updated course
 */
export const updateCourse = async (
  id: string,
  data: Partial<ReadonlyCourseFormValues>
): Promise<ApiClientResponse<ReadonlyCourse>> => {
  // For mutations, we use no-store to ensure we're not using cached data
  const response = await apiClient<ReadonlyCourse>(
    `${COURSE_BASE_PATH}/${id}`,
    {
      method: 'PATCH',
      body: data,
      cache: 'no-store',
    }
  );

  // Invalidate the course and courses cache tags after updating
  // This would be implemented when Next.js provides an API for this
  // Currently, we would use revalidatePath or revalidateTag in a route handler

  return response;
};

/**
 * Deletes a course (soft delete)
 * @param id - Course ID
 * @returns Success response
 */
export const deleteCourse = async (
  id: string
): Promise<ApiClientResponse<void>> => {
  return await apiClient<void>(`${COURSE_BASE_PATH}/${id}`, {
    method: 'DELETE',
  });
};

/**
 * Permanently deletes a course (hard delete)
 * @param id - Course ID
 * @returns Success response
 */
export const hardDeleteCourse = async (
  id: string
): Promise<ApiClientResponse<void>> => {
  return await apiClient<void>(`${COURSE_BASE_PATH}/${id}/hard`, {
    method: 'DELETE',
  });
};

/**
 * Updates the status of a course
 * @param id - Course ID
 * @param status - New status value
 * @returns Updated course
 */
export const updateCourseStatus = async (
  id: string,
  status: string
): Promise<ApiClientResponse<ReadonlyCourse>> => {
  return await apiClient<ReadonlyCourse>(`${COURSE_BASE_PATH}/${id}/status`, {
    method: 'PATCH',
    body: { status },
  });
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

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

export class CourseService {
  static async getCourse(courseId: string): Promise<CourseFormData | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/courses/${courseId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch course');
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching course:', error);
      return null;
    }
  }

  static async saveCourse(
    courseId: string,
    data: CourseFormData
  ): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/courses/${courseId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...data,
          status: 'draft',
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save course');
      }

      return true;
    } catch (error) {
      console.error('Error saving course:', error);
      return false;
    }
  }

  static async publishCourse(
    courseId: string,
    data: CourseFormData
  ): Promise<boolean> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/courses/${courseId}/publish`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ...data,
            publish: {
              ...data.publish,
              publishStatus: 'published',
              publishedAt: new Date().toISOString(),
            },
          }),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to publish course');
      }

      return true;
    } catch (error) {
      console.error('Error publishing course:', error);
      return false;
    }
  }

  static async uploadFile(
    file: File,
    courseId: string,
    type: 'thumbnail' | 'promo' | 'resource'
  ): Promise<string | null> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('courseId', courseId);
      formData.append('type', type);

      const response = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to upload file');
      }

      const result = await response.json();
      return result.url;
    } catch (error) {
      console.error('Error uploading file:', error);
      return null;
    }
  }
}
