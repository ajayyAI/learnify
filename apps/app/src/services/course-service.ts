import type { CourseCreateFormValues } from '@/app/(admin)/dashboard/courses/_components/forms/schema';
import { apiClient } from '@/lib/api/api-client';
import type {
  ApiClientResponse,
  TransformedPaginatedResponse,
} from '@/lib/api/types';
import type { CourseQueryParams } from '@/types';
import type { Course } from '@learnify/types';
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
  try {
    const response = await apiClient<{
      items: ReadonlyCourse[];
      meta: {
        pagination: TransformedPaginatedResponse<ReadonlyCourse>['pagination'];
      };
    }>(COURSE_BASE_PATH, { params });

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
 * @returns Course data
 */
export const getCourseBySlug = async (
  slug: string
): Promise<ApiClientResponse<ReadonlyCourse>> => {
  return await apiClient<ReadonlyCourse>(`${COURSE_BASE_PATH}/slug/${slug}`);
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
  return await apiClient<ReadonlyCourse>(COURSE_BASE_PATH, {
    method: 'POST',
    body: data,
  });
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
  return await apiClient<ReadonlyCourse>(`${COURSE_BASE_PATH}/${id}`, {
    method: 'PATCH',
    body: data,
  });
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
 * Adds an instructor to a course
 * @param courseId - Course ID
 * @param instructorId - Instructor ID
 * @returns Success response
 */
export const addInstructorToCourse = async (
  courseId: string,
  instructorId: string
): Promise<ApiClientResponse<void>> => {
  return await apiClient<void>(
    `${COURSE_BASE_PATH}/${courseId}/instructors/${instructorId}`,
    {
      method: 'POST',
    }
  );
};

/**
 * Removes an instructor from a course
 * @param courseId - Course ID
 * @param instructorId - Instructor ID
 * @returns Success response
 */
export const removeInstructorFromCourse = async (
  courseId: string,
  instructorId: string
): Promise<ApiClientResponse<void>> => {
  return await apiClient<void>(
    `${COURSE_BASE_PATH}/${courseId}/instructors/${instructorId}`,
    {
      method: 'DELETE',
    }
  );
};
