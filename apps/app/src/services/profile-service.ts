import { type ApiClientResponse, apiClient } from '@/lib/api';
import type { User } from '@learnify/types';
import { PROFILE_BASE_PATH } from './constants';

export const getProfile = async (): Promise<{
  success: boolean;
  status: number;
  data?: User;
  message?: string;
}> => {
  const response: ApiClientResponse<User> = await apiClient<User>(
    `${PROFILE_BASE_PATH}/me`
  );
  if (response.success && response.data) {
    return {
      success: true,
      status: response.status,
      data: response.data,
    };
  }
  return {
    success: false,
    status: response.status,
    message: response.error || 'Failed to fetch profile',
  };
};

export const updateProfile = async (
  data: Partial<User>
): Promise<{
  success: boolean;
  status: number;
  data?: User;
  message?: string;
}> => {
  const response: ApiClientResponse<User> = await apiClient<User>(
    `${PROFILE_BASE_PATH}/me`,
    {
      method: 'PUT',
      body: data,
    }
  );
  if (response.success && response.data) {
    return {
      success: true,
      status: response.status,
      data: response.data,
    };
  }
  return {
    success: false,
    status: response.status,
    message: response.error || 'Failed to update profile',
  };
};
