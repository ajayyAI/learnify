import { apiClient } from '@/lib/api/api-client';
import type { ApiClientResponse } from '@/lib/api/types';
import { ASSETS_BASE_PATH } from './constants';

// Type definitions for video assets
export interface VideoUploadRequest {
  lessonId: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  altText?: string;
  metadata?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface VideoUploadResponse {
  assetId: string;
  uploadUrl: string;
  expiresAt: string;
}

export interface VideoPlaybackData {
  streamingUrl: string;
  thumbnailUrl?: string;
  playbackId?: string;
  hlsUrl?: string;
  mp4Url?: string;
  tokens?: {
    playback: {
      token: string;
    };
    thumbnail: {
      token: string;
    };
  };
  // Additional properties for content listing
  status?: string;
  duration?: number;
  createdAt?: string;
  fileName?: string;
  lessonId?: string;
}

// Course asset types
export interface CourseAssetUploadRequest {
  courseId: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  altText?: string;
  metadata?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface CourseAssetUploadResponse {
  assetId: string;
  uploadUrl: string;
  expiresAt: string;
}

/**
 * Initiates a video upload for a lesson
 * @param data - Video upload request data
 * @returns Upload URL and asset ID
 */
export const createLessonVideoAsset = async (
  data: VideoUploadRequest
): Promise<ApiClientResponse<VideoUploadResponse>> => {
  try {
    const response = await apiClient<VideoUploadResponse>(
      `${ASSETS_BASE_PATH}/video`,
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

/**
 * Gets video playback data for a lesson
 * @param lessonId - Lesson ID
 * @returns Video playback data
 */
export const getLessonVideoData = async (
  lessonId: string
): Promise<ApiClientResponse<VideoPlaybackData>> => {
  try {
    const response = await apiClient<VideoPlaybackData>(
      `${ASSETS_BASE_PATH}/lesson/${lessonId}/video`,
      {
        method: 'GET',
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

/**
 * Gets preview video playback data for a lesson
 * @param lessonId - Lesson ID
 * @returns Video playback data
 */
export const getLessonVideoPreviewData = async (
  lessonId: string
): Promise<ApiClientResponse<VideoPlaybackData>> => {
  try {
    const response = await apiClient<VideoPlaybackData>(
      `${ASSETS_BASE_PATH}/lesson/${lessonId}/video/preview`,
      {
        method: 'GET',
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

/**
 * Uploads a course thumbnail asset
 * @param data - Thumbnail upload data
 * @returns Asset upload response with URL for direct upload
 */
export const createCourseThumbnailAsset = async (
  data: CourseAssetUploadRequest
): Promise<ApiClientResponse<CourseAssetUploadResponse>> => {
  try {
    const response = await apiClient<CourseAssetUploadResponse>(
      `${ASSETS_BASE_PATH}/course/thumbnail`,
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

/**
 * Uploads a course promo video asset
 * @param data - Promo video upload data
 * @returns Asset upload response with URL for direct upload
 */
export const createCoursePromoVideoAsset = async (
  data: CourseAssetUploadRequest
): Promise<ApiClientResponse<CourseAssetUploadResponse>> => {
  try {
    const response = await apiClient<CourseAssetUploadResponse>(
      `${ASSETS_BASE_PATH}/course/promo-video`,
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

/**
 * Confirms that an asset has been uploaded
 * @param assetId - Asset ID to confirm
 * @returns Confirmation result
 */
export const confirmAssetUpload = async (
  assetId: string
): Promise<ApiClientResponse<{ assetId: string }>> => {
  try {
    const response = await apiClient<{ assetId: string }>(
      `${ASSETS_BASE_PATH}/${assetId}/confirm`,
      {
        method: 'POST',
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

/**
 * Deletes an asset by its ID.
 * @param assetId - ID of the asset to delete
 */
export const deleteAsset = async (
  assetId: string
): Promise<ApiClientResponse<null>> => {
  try {
    const response = await apiClient<null>(`${ASSETS_BASE_PATH}/${assetId}`, {
      method: 'DELETE',
    });
    return {
      data: null,
      error: response.error,
      status: response.status,
      success: response.success,
    };
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Failed to delete asset',
      status: 500,
      success: false,
    };
  }
};
