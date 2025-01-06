'use server';

import { fetchClient } from '@/lib/http/fetch-client';
import type { ApiResponse } from '@learnify/types';

type UploadMediaResponse = {
  assetId: string;
  url: string;
};

export async function getUploadUrl(
  fileType: 'video' | 'image',
  fileName: string,
  fileSize: number,
  contentType: string
): Promise<ApiResponse<UploadMediaResponse>> {
  try {
    const response = await fetchClient('/api/v1/media/image/generate-url', {
      method: 'POST',
      body: JSON.stringify({
        fileType,
        fileName,
        fileSize,
        contentType,
      }),
    });

    return response;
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
        path: '/api/v1/courses/media/upload-url',
        method: 'POST',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}

export async function completeUpload(
  uploadId: string,
  fileType: 'video' | 'image'
): Promise<ApiResponse<{ assetId: string }>> {
  try {
    return await fetchClient('/api/v1/courses/media/complete-upload', {
      method: 'POST',
      body: JSON.stringify({
        uploadId,
        fileType,
      }),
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
        path: '/api/v1/courses/media/complete-upload',
        method: 'POST',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}
