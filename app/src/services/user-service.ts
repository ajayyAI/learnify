import { apiClient } from '@/lib/api/api-client';
import type { PaginatedResponse } from '@/lib/api/api.response.type';
import type { ApiClientResponse } from '@/lib/api/types';
import type {
  ChartData,
  DashboardAnalyticsResponse,
  Enrollment,
  User,
} from '@/types';
import { USER_BASE_PATH } from './constants';

const DASHBOARD_BASE_PATH = '/api/v1/dashboard';

/**
 * Get dashboard analytics data.
 * @returns Dashboard analytics data with trends.
 */
export const getDashboardAnalytics = () => {
  return apiClient<DashboardAnalyticsResponse>(
    `${DASHBOARD_BASE_PATH}/analytics`
  );
};

/**
 * Get enrollment chart data.
 * @param months Number of months to include in the chart.
 * @returns Enrollment chart data.
 */
export const getEnrollmentChartData = (months = 12) => {
  return apiClient<ChartData[]>(`${DASHBOARD_BASE_PATH}/enrollment-chart`, {
    params: { months },
  });
};

/**
 * Get recent enrollments.
 * @param limit Number of recent enrollments to return.
 * @returns Recent enrollments.
 */
export const getRecentEnrollments = (limit = 10) => {
  return apiClient<Enrollment[]>(`${DASHBOARD_BASE_PATH}/recent-enrollments`, {
    params: { limit },
  });
};

/**
 * Get recent users.
 * @param limit Number of recent users to return.
 * @returns Recent users.
 */
export const getRecentUsers = (limit = 10) => {
  return apiClient<User[]>(`${DASHBOARD_BASE_PATH}/recent-users`, {
    params: { limit },
  });
};

/**
 * Search users by name or email.
 * @param query Search query (min 2 chars).
 * @returns Array of User objects.
 */
export const searchUsers = async (query: string): Promise<User[]> => {
  const response: ApiClientResponse<User[]> = await apiClient<User[]>(
    USER_BASE_PATH,
    {
      params: { q: query },
    }
  );
  if (!response.success || !response.data) {
    throw new Error(response.error || 'Failed to search users');
  }
  return response.data;
};

/**
 * Get all users with pagination for admin dashboard.
 * @param skip Number of records to skip.
 * @param take Number of records to return.
 * @returns Paginated response of users.
 */
export const getAllUsers = async (
  skip?: number,
  take?: number
): Promise<ApiClientResponse<PaginatedResponse<User>>> => {
  try {
    const response = await apiClient<PaginatedResponse<User>>(
      `${USER_BASE_PATH}/admin/all`,
      {
        params: { skip, take },
      }
    );

    return {
      data: response.data,
      error: response.error,
      status: response.status,
      success: response.success,
    };
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Failed to fetch users',
      status: 500,
      success: false,
    };
  }
};

/**
 * Get user by ID.
 * @param userId User ID.
 * @returns User object.
 */
export const getUserById = async (
  userId: string
): Promise<ApiClientResponse<User>> => {
  try {
    const response = await apiClient<User>(`${USER_BASE_PATH}/${userId}`);

    return {
      data: response.data,
      error: response.error,
      status: response.status,
      success: response.success,
    };
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Failed to fetch user',
      status: 500,
      success: false,
    };
  }
};

/**
 * Update user by ID (admin only).
 * @param userId User ID.
 * @param data User data to update.
 * @returns Updated User object.
 */
export const updateUser = async (
  userId: string,
  data: Partial<User>
): Promise<ApiClientResponse<User>> => {
  try {
    const response = await apiClient<User>(`${USER_BASE_PATH}/${userId}`, {
      method: 'PATCH',
      body: data,
    });

    return {
      data: response.data,
      error: response.error,
      status: response.status,
      success: response.success,
    };
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Failed to update user',
      status: 500,
      success: false,
    };
  }
};

/**
 * Toggle user active status.
 * @param userId User ID.
 * @param isActive New active status.
 * @returns Updated User object.
 */
export const toggleUserStatus = async (
  userId: string,
  isActive: boolean
): Promise<ApiClientResponse<User>> => {
  return await updateUser(userId, { isActive });
};
