'use server';

import { http } from '@/lib/http/fetch-client';
import type { ApiResponse } from '@learnify/types';

// Types
type AssetType = 'VIDEO' | 'IMAGE';
type AssetPurpose =
  | 'COURSE_PREVIEW'
  | 'COURSE_THUMBNAIL'
  | 'COURSE_CHAPTER'
  | 'USER_AVATAR'
  | 'USER_CONTENT';

interface UploadRequestDto {
  filename: string;
  contentType: string;
  fileSize: number;
  type: AssetType;
  purpose: AssetPurpose;
}

interface UploadResponseDto {
  url: string;
  assetId: string;
}

interface AssetResponseDto {
  assetId: string;
}

interface AssetUrlResponseDto {
  url: string;
}

// Error handling utility
const handleApiError = (
  error: unknown,
  path: string,
  method: string
): ApiResponse<never> => ({
  success: false,
  error: {
    message:
      error instanceof Error ? error.message : 'An unexpected error occurred',
    code: 'NETWORK_ERROR',
  },
  meta: {
    timestamp: new Date().toISOString(),
    requestId: 'client-error',
    path,
    method,
    statusCode: 500,
    processingTime: 0,
  },
});

// API Functions
export async function getUploadUrl(
  dto: UploadRequestDto
): Promise<ApiResponse<UploadResponseDto>> {
  try {
    const response = await http.post<ApiResponse<UploadResponseDto>>(
      '/api/v1/media/upload/request',
      dto
    );
    return response;
  } catch (error) {
    return handleApiError(error, '/api/v1/media/upload/request', 'POST');
  }
}

export async function completeUpload(
  assetId: string
): Promise<ApiResponse<AssetResponseDto>> {
  try {
    const response = await http.post<ApiResponse<AssetResponseDto>>(
      `/api/v1/media/upload/${assetId}/complete`
    );
    return response;
  } catch (error) {
    return handleApiError(
      error,
      `/api/v1/media/upload/${assetId}/complete`,
      'POST'
    );
  }
}

export async function getAssetUrl(
  assetId: string
): Promise<ApiResponse<AssetUrlResponseDto>> {
  try {
    const response = await http.get<ApiResponse<AssetUrlResponseDto>>(
      `/api/v1/media/${assetId}/url`,
      {
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
    return response;
  } catch (error) {
    return handleApiError(error, `/media/${assetId}/url`, 'GET');
  }
}
