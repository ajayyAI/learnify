import { apiClient } from '@/lib/api/api-client';
import type {
  ApiClientResponse,
  ApiQueryParams,
  TransformedPaginatedResponse,
} from '@/lib/api/types';
import type { EnrolledCourseWithDetails } from '@/types';
import { toast } from '@learnify/design-system/components/ui/sonner';
import type { Enrollment } from '@learnify/types';
import { ENROLLMENT_BASE_PATH } from './constants';

/**
 * Type aliases for immutability, consistent with other services
 */
type ReadonlyEnrollment = Readonly<Enrollment>;
type ReadonlyEnrolledCourseWithDetails = Readonly<EnrolledCourseWithDetails>;

/**
 * Query parameters for enrollment requests
 * Simplified to include only essential parameters
 */
export interface EnrollmentQueryParams extends ApiQueryParams {
  skip?: number;
  take?: number;
  orderByField?:
    | 'enrolledAt'
    | 'lastAccessedAt'
    | 'progressPercentage'
    | 'updatedAt';
  orderByDirection?: 'asc' | 'desc';
  status?: string;
}

/**
 * Get enrollments for the current authenticated user with course details
 * Uses the optimized API endpoint that leverages server-side authentication
 *
 * @param params - Query parameters including pagination and filters
 * @param headers - Optional headers for SSR cookie forwarding
 * @returns Paginated list of enrollments with course details
 */
export const getMyEnrollments = async (
  params?: EnrollmentQueryParams,
  headers?: HeadersInit
): Promise<
  ApiClientResponse<
    TransformedPaginatedResponse<ReadonlyEnrolledCourseWithDetails>
  >
> => {
  try {
    const response = await apiClient<{
      items: ReadonlyEnrolledCourseWithDetails[];
      meta: {
        pagination: TransformedPaginatedResponse<ReadonlyEnrolledCourseWithDetails>['pagination'];
      };
    }>(`${ENROLLMENT_BASE_PATH}/my-enrollments`, {
      params,
      headers,
    });

    if (!response.success || !response.data) {
      return {
        data: null,
        error: response.error,
        status: response.status,
        success: false,
      };
    }

    return {
      data: {
        items: response.data.items,
        pagination: response.data.meta?.pagination,
      },
      error: null,
      status: response.status,
      success: true,
    };
  } catch (error) {
    toast.error('Failed to fetch your enrollments');

    return {
      data: null,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to fetch your enrollments',
      status: 500,
      success: false,
    };
  }
};

/**
 * Get a specific enrollment by ID
 * @param enrollmentId - Enrollment ID
 * @param options - Additional options for the request
 * @returns Enrollment data
 */
export const getEnrollmentById = async (
  enrollmentId: string,
  options: {
    includeProgress?: boolean;
    includeCertificate?: boolean;
  } = {}
): Promise<ApiClientResponse<ReadonlyEnrollment>> => {
  return await apiClient<ReadonlyEnrollment>(
    `${ENROLLMENT_BASE_PATH}/${enrollmentId}`,
    {
      params: options,
    }
  );
};

/**
 * Get enrollment progress for a specific course
 * @param courseId - Course ID
 * @param userId - User ID
 * @returns Enrollment data with progress information
 */
export const getEnrollmentProgress = async (
  courseId: string,
  userId: string
): Promise<ApiClientResponse<ReadonlyEnrollment>> => {
  return await apiClient<ReadonlyEnrollment>(
    `${ENROLLMENT_BASE_PATH}/user/${userId}/course/${courseId}`,
    {
      params: {
        includeProgress: true,
      },
    }
  );
};

/**
 * Update the last accessed lesson for an enrollment
 * @param enrollmentId - Enrollment ID
 * @param lessonId - Lesson ID
 * @returns Updated enrollment
 */
export const updateLastAccessedLesson = async (
  enrollmentId: string,
  lessonId: string
): Promise<ApiClientResponse<ReadonlyEnrollment>> => {
  return await apiClient<ReadonlyEnrollment>(
    `${ENROLLMENT_BASE_PATH}/${enrollmentId}`,
    {
      method: 'PATCH',
      body: { lastLessonId: lessonId },
    }
  );
};

export const getAllEnrollments = async (
  params?: EnrollmentQueryParams,
  headers?: HeadersInit
): Promise<
  ApiClientResponse<
    TransformedPaginatedResponse<ReadonlyEnrolledCourseWithDetails>
  >
> => {
  try {
    const response = await apiClient<{
      items: ReadonlyEnrolledCourseWithDetails[];
      meta: {
        pagination: TransformedPaginatedResponse<ReadonlyEnrolledCourseWithDetails>['pagination'];
      };
    }>(`${ENROLLMENT_BASE_PATH}`, {
      params,
      headers,
    });

    if (!response.success || !response.data) {
      return {
        data: null,
        error: response.error,
        status: response.status,
        success: false,
      };
    }

    return {
      data: {
        items: response.data.items,
        pagination: response.data.meta?.pagination,
      },
      error: null,
      status: response.status,
      success: true,
    };
  } catch (error) {
    toast.error('Failed to fetch your enrollments');

    return {
      data: null,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to fetch your enrollments',
      status: 500,
      success: false,
    };
  }
};
