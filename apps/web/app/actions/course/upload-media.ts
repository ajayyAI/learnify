'use server';

import { fetchClient } from '@/lib/http/fetch-client';
import type { ApiResponse } from '@learnify/types';

type UploadRequestDto = {
  filename: string;
  contentType: string;
  fileSize: number;
  type: 'VIDEO' | 'IMAGE';
  purpose:
    | 'COURSE_THUMBNAIL'
    | 'COURSE_PREVIEW'
    | 'COURSE_CHAPTER'
    | 'USER_AVATAR'
    | 'USER_CONTENT';
};

type UploadMediaResponse = {
  assetId: string;
  url: string;
};

type AssetResponseDto = {
  assetId: string;
};

export async function getUploadUrl(
  request: UploadRequestDto
): Promise<ApiResponse<UploadMediaResponse>> {
  try {
    return await fetchClient('/api/v1/media/upload/request', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  } catch (error) {
    return {
      success: false,
      error: {
        message:
          error instanceof Error ? error.message : 'Failed to get upload URL',
        code: 'NETWORK_ERROR',
      },
      meta: {
        timestamp: new Date().toISOString(),
        requestId: 'client-error',
        path: '/api/v1/media/upload/request',
        method: 'POST',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}

export async function completeUpload(
  assetId: string
): Promise<ApiResponse<AssetResponseDto>> {
  try {
    return await fetchClient(`/api/v1/media/upload/${assetId}/complete`, {
      method: 'POST',
    });
  } catch (error) {
    return {
      success: false,
      error: {
        message:
          error instanceof Error ? error.message : 'Failed to complete upload',
        code: 'NETWORK_ERROR',
      },
      meta: {
        timestamp: new Date().toISOString(),
        requestId: 'client-error',
        path: `/api/v1/media/upload/${assetId}/complete`,
        method: 'POST',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}
