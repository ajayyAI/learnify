import { type ApiClientResponse, apiClient } from '@/lib/api';
import {
  type Resource,
  ResourceType,
  type UploadUrlResponse,
} from '@learnify/types';

// Base API paths
const API_BASE_PATH = '/api/v1';
const ASSETS_BASE_PATH = `${API_BASE_PATH}/assets`;
const LESSON_RESOURCES_BASE_PATH = `${ASSETS_BASE_PATH}/lesson`;

/**
 * Retrieves all resources for a lesson
 * @param lessonId - Lesson ID
 * @returns List of lesson resources
 */
export const getLessonResources = async (
  lessonId: string
): Promise<ApiClientResponse<Resource[]>> => {
  try {
    const response = await apiClient<Resource[]>(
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
      `${LESSON_RESOURCES_BASE_PATH}/resource`,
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
      `${LESSON_RESOURCES_BASE_PATH}/resource`,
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
