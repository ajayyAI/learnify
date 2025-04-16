import { apiClient } from '@/lib/api/api-client';
import type { ApiClientResponse } from '@/lib/api/types';

const ASSETS_BASE_PATH = '/api/v1/assets';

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
 * Confirms that a video asset has been uploaded
 * @param assetId - Asset ID to confirm
 * @returns Confirmation result
 */
export const confirmVideoAssetUpload = async (
  assetId: string
): Promise<ApiClientResponse<{ assetId: string }>> => {
  try {
    const response = await apiClient<{ assetId: string }>(
      `${ASSETS_BASE_PATH}/lesson/${assetId}/confirm`,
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
