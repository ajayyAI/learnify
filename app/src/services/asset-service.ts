import { apiClient } from '@/lib/api/api-client';
import type { ApiClientResponse } from '@/lib/api/types';
import {
  type CourseAssetUploadRequest,
  type CourseAssetUploadResponse,
  type Resource,
  ResourceType,
  type UploadUrlResponse,
  type VideoPlaybackData,
  type VideoUploadRequest,
  type VideoUploadResponse,
} from '@/types';
import { ASSETS_ADMIN_BASE_PATH, ASSETS_BASE_PATH } from './constants';

// ================
// ASSET CONFIRMATION: This will be removed after the webhook from R2 is implemented.
// ================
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
 * Generates a download URL for a lesson resource
 * @param resourceId - Resource ID
 * @returns Download URL for the resource
 */
export const generateResourceDownloadUrl = async (
  resourceId: string
): Promise<
  ApiClientResponse<{
    downloadUrl: string;
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
    expiresAt: string;
  }>
> => {
  try {
    const response = await apiClient<{
      downloadUrl: string;
      fileName: string;
      mimeType: string;
      fileSizeBytes: number;
      expiresAt: string;
    }>(`${ASSETS_BASE_PATH}/download/${resourceId}`);

    return {
      data: response.data,
      error: response.error,
      status: response.status,
      success: !!response.data,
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

// ================  ADMIN ROUTES  ================
export const createLessonVideoAsset = async (
  data: VideoUploadRequest
): Promise<ApiClientResponse<VideoUploadResponse>> => {
  try {
    const response = await apiClient<VideoUploadResponse>(
      `${ASSETS_ADMIN_BASE_PATH}/video`,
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

export const createCourseThumbnailAsset = async (
  data: CourseAssetUploadRequest
): Promise<ApiClientResponse<CourseAssetUploadResponse>> => {
  try {
    const response = await apiClient<CourseAssetUploadResponse>(
      `${ASSETS_ADMIN_BASE_PATH}/course/thumbnail`,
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

export const createCoursePromoVideoAsset = async (
  data: CourseAssetUploadRequest
): Promise<ApiClientResponse<CourseAssetUploadResponse>> => {
  try {
    const response = await apiClient<CourseAssetUploadResponse>(
      `${ASSETS_ADMIN_BASE_PATH}/course/promo-video`,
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

export const deleteAsset = async (
  assetId: string
): Promise<ApiClientResponse<null>> => {
  try {
    const response = await apiClient<null>(
      `${ASSETS_ADMIN_BASE_PATH}/${assetId}`,
      {
        method: 'DELETE',
      }
    );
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

// ================  ADMIN RESOURCE ROUTES  ================
export const deleteLessonResource = async (
  resourceId: string
): Promise<ApiClientResponse<void>> => {
  try {
    const response = await apiClient<void>(
      `${ASSETS_ADMIN_BASE_PATH}/lesson/resource/${resourceId}`,
      {
        method: 'DELETE',
      }
    );

    return {
      data: null,
      error: response.error,
      status: response.status,
      success: response.success,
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
 * Creates a new external resource (URL-based)
 * @param data - Resource data with URL
 * @returns Created resource with ID
 */
export const createExternalResource = async ({
  lessonId,
  resourceTitle: title,
  externalUrl,
}: {
  lessonId: string;
  resourceTitle: string;
  externalUrl: string;
}): Promise<ApiClientResponse<Resource>> => {
  try {
    const requestData = {
      lessonId,
      resourceTitle: title,
      externalUrl,
      resourceType: ResourceType.EXTERNAL,
    };

    const response = await apiClient<Resource>(
      `${ASSETS_ADMIN_BASE_PATH}/lesson/resource`,
      {
        method: 'POST',
        body: requestData,
      }
    );

    return {
      data: response.data,
      error: response.error,
      status: response.status,
      success: !!response.data,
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
 * Creates a new internal resource (file-based) and gets S3 upload URL
 * @param data - Resource data with file details
 * @returns Upload URL and resource details
 */
export const createInternalResource = async ({
  lessonId,
  resourceTitle: title,
  fileName,
  mimeType,
  fileSizeBytes,
  altText,
  metadata,
}: {
  lessonId: string;
  resourceTitle: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  altText?: string;
  metadata?: Record<string, unknown>;
}): Promise<ApiClientResponse<UploadUrlResponse>> => {
  try {
    const requestData = {
      lessonId,
      resourceTitle: title,
      fileName,
      mimeType,
      fileSizeBytes,
      altText,
      metadata,
      resourceType: ResourceType.INTERNAL,
    };

    const response = await apiClient<UploadUrlResponse>(
      `${ASSETS_ADMIN_BASE_PATH}/lesson/resource`,
      {
        method: 'POST',
        body: requestData,
      }
    );

    return {
      data: response.data,
      error: response.error,
      status: response.status,
      success: !!response.data,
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
