import { toast } from '@/components/ui/sonner';
import { apiClient } from '@/lib/api/api-client';
import type {
  ApiClientResponse,
  ApiQueryParams,
  TransformedPaginatedResponse,
} from '@/lib/api/types';
import type { EnrolledCourseWithDetails } from '@/types';
import { ENROLLMENT_ADMIN_BASE_PATH, ENROLLMENT_BASE_PATH } from './constants';

/**
 * Type aliases for immutability, consistent with other services
 */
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
    }>(`${ENROLLMENT_ADMIN_BASE_PATH}`, {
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
