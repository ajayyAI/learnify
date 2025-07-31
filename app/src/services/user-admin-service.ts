import { apiClient } from '@/lib/api/api-client';
import type { PaginatedResponse } from '@/lib/api/api.response.type';
import type { ApiClientResponse } from '@/lib/api/types';
import type { User } from '@/types';
import { USER_ADMIN_BASE_PATH } from './constants';

/**
 * Search users by name or email.
 * @param query Search query (min 2 chars).
 * @returns Array of User objects.
 */
export const searchUsers = async (query: string): Promise<User[]> => {
  const response: ApiClientResponse<User[]> = await apiClient<User[]>(
    USER_ADMIN_BASE_PATH,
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
 * @param headers Optional headers for authentication.
 * @returns Paginated response of users.
 */
export const getAllUsers = async (
  skip?: number,
  take?: number,
  headers?: HeadersInit
): Promise<ApiClientResponse<PaginatedResponse<User>>> => {
  try {
    const response = await apiClient<PaginatedResponse<User>>(
      `${USER_ADMIN_BASE_PATH}/all`,
      {
        params: { skip, take },
        headers,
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
    const response = await apiClient<User>(
      `${USER_ADMIN_BASE_PATH}/${userId}`,
      {
        method: 'PATCH',
        body: data,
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
