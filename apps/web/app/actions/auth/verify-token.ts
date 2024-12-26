'use server';

import { http } from '@/lib/http/fetch-client';
import type { ApiResponse } from '@learnify/types';
import { ErrorCode } from '@learnify/types';

export async function verifyToken(
  token: string
): Promise<ApiResponse<{ message: string }>> {
  try {
    return await http.post<ApiResponse<{ message: string }>>(
      '/api/v1/auth/verify-token',
      {
        token,
      }
    );
  } catch (_error) {
    return {
      success: false,
      error: {
        code: ErrorCode.NETWORK_ERROR,
        message: 'Failed to connect to the server. Please try again.',
      },
      meta: {
        timestamp: new Date().toISOString(),
        requestId: 'client-error',
        path: '/api/v1/auth/verify-token',
        method: 'POST',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}
