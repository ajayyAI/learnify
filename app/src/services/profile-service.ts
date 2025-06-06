import { type ApiClientResponse, apiClient } from '@/lib/api';
import type {
  CourseAssetUploadRequest,
  CourseAssetUploadResponse,
} from './asset-service';
import { ASSETS_BASE_PATH, USER_BASE_PATH } from './constants';

export interface ProfileDetails {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role: string;
  isActive: boolean;
  emailVerified: boolean;
  bio?: string | null;
  headline?: string | null;
  website?: string | null;
  socialLinks?: Record<string, string> | null;
  createdAt: string;
  updatedAt: string;
  enrollmentCount: number;
  coursesCreated: number;
}

export interface UpdateProfileRequest {
  name?: string;
  headline?: string | null;
  bio?: string | null;
  website?: string | null;
  socialLinks?: Record<string, string> | null;
  avatarId?: string | null;
}

/**
 * Get the current user's profile details
 */
export const getProfileDetails = async (options?: {
  cookie?: string;
}): Promise<ApiClientResponse<ProfileDetails>> => {
  try {
    const response = await apiClient<ProfileDetails>(`${USER_BASE_PATH}/me`, {
      headers: options?.cookie ? { cookie: options.cookie } : undefined,
    });

    if (response.data) {
      return {
        data: response.data,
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
      error: error instanceof Error ? error.message : 'An error occurred',
      status: 500,
      success: false,
    };
  }
};

/**
 * Update the current user's profile details
 */
export const updateProfileDetails = async (
  data: Partial<ProfileDetails>
): Promise<ApiClientResponse<ProfileDetails>> => {
  try {
    const response = await apiClient<ProfileDetails>(`${USER_BASE_PATH}/me`, {
      method: 'PATCH',
      body: data,
    });

    if (response.data) {
      return {
        data: response.data,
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
      error: error instanceof Error ? error.message : 'An error occurred',
      status: 500,
      success: false,
    };
  }
};

/**
 * Uploads a profile avatar asset
 * @param data - Avatar upload data
 */
export const createProfileAvatar = async (
  data: CourseAssetUploadRequest
): Promise<ApiClientResponse<CourseAssetUploadResponse>> => {
  try {
    const response = await apiClient<CourseAssetUploadResponse>(
      `${ASSETS_BASE_PATH}/profile/avatar`,
      {
        method: 'POST',
        body: data,
      }
    );

    if (response.data) {
      return {
        data: response.data,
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
      error: error instanceof Error ? error.message : 'An error occurred',
      status: 500,
      success: false,
    };
  }
};
