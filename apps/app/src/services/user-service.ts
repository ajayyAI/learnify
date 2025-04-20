import { apiClient } from '@/lib/api/api-client';
import type { ApiClientResponse } from '@/lib/api/types';
import type { User } from '@learnify/types';
import { USER_BASE_PATH } from './constants';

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
