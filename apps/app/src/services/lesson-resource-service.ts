import { type ApiClientResponse, apiClient } from '@/lib/api';

// Base API paths
const API_BASE_PATH = '/api/v1';
const ASSETS_BASE_PATH = `${API_BASE_PATH}/assets`;
const LESSON_RESOURCES_BASE_PATH = `${ASSETS_BASE_PATH}/lesson`;

// Standardized response types
export interface ResourceResponse {
  id: string;
  title: string;
  type: string;
  assetId: string | null;
  resourceType: 'INTERNAL' | 'EXTERNAL';
  externalUrl?: string;
  fileName?: string;
  mimeType?: string;
  fileSizeBytes?: number;
}

export interface UploadUrlResponse {
  assetId: string;
  resourceId: string;
  uploadUrl: string;
  expiresAt: string;
  resourceType: 'INTERNAL' | 'EXTERNAL';
}

/**
 * Retrieves all resources for a lesson
 * @param lessonId - Lesson ID
 * @returns List of lesson resources
 */
export const getLessonResources = async (
  lessonId: string
): Promise<ApiClientResponse<ResourceResponse[]>> => {
  try {
    const response = await apiClient<ResourceResponse[]>(
      `${LESSON_RESOURCES_BASE_PATH}/${lessonId}/resources`
    );

    return {
      data: response.data || [],
      error: response.error,
      status: response.status,
      success: !!response.data,
    };
  } catch (error) {
    return {
      data: [],
      error: error instanceof Error ? error.message : 'An error occurred',
      status: 500,
      success: false,
    };
  }
};

/**
 * Deletes a lesson resource
 * @param resourceId - Resource ID
 * @returns Success response
 */
export const deleteLessonResource = async (
  resourceId: string
): Promise<ApiClientResponse<void>> => {
  try {
    const response = await apiClient<void>(
      `${LESSON_RESOURCES_BASE_PATH}/resource/${resourceId}`,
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
export const createExternalResource = async (data: {
  lessonId: string;
  resourceTitle: string;
  externalUrl: string;
}): Promise<ApiClientResponse<ResourceResponse>> => {
  try {
    const response = await apiClient<ResourceResponse>(
      `${LESSON_RESOURCES_BASE_PATH}/resource`,
      {
        method: 'POST',
        body: {
          ...data,
          resourceType: 'EXTERNAL',
        },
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
export const createInternalResource = async (data: {
  lessonId: string;
  resourceTitle: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  altText?: string;
  metadata?: Record<string, unknown>;
}): Promise<ApiClientResponse<UploadUrlResponse>> => {
  try {
    const response = await apiClient<UploadUrlResponse>(
      `${LESSON_RESOURCES_BASE_PATH}/resource`,
      {
        method: 'POST',
        body: {
          ...data,
          resourceType: 'INTERNAL',
        },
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
 * Confirms that an asset has been successfully uploaded
 * @param assetId - Asset ID to confirm
 * @returns Success response
 */
export const confirmAssetUpload = async (
  assetId: string
): Promise<ApiClientResponse<void>> => {
  try {
    const response = await apiClient<void>(
      `${ASSETS_BASE_PATH}/${assetId}/confirm`,
      {
        method: 'POST',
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
