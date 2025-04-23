import { apiClient } from '@/lib/api/api-client';
import type {
  ApiClientResponse,
  TransformedPaginatedResponse,
} from '@/lib/api/types';
import type { Enrollment } from '@learnify/types';
import { ENROLLMENTS_BASE_PATH } from './constants';

/**
 * Fetch paginated enrollments for a given user
 * @param userId - ID of the user
 * @param params - Pagination and filter parameters
 */
export const getUserEnrollments = async (
  userId: string,
  params?: {
    skip?: number;
    take?: number;
    status?: string;
    includeProgress?: boolean;
    includeCertificate?: boolean;
  }
): Promise<ApiClientResponse<TransformedPaginatedResponse<Enrollment>>> => {
  return await apiClient<TransformedPaginatedResponse<Enrollment>>(
    `${ENROLLMENTS_BASE_PATH}/user/${userId}`,
    { params }
  );
};
