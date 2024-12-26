'use server';

import { BACKEND_URL } from '@/lib/constants';
import type { ApiResponse } from '@learnify/types';
import { ErrorCode } from '@learnify/types';

export async function verifyToken(
  token: string
): Promise<ApiResponse<{ message: string }>> {
  try {
    const response = await fetch(`${BACKEND_URL}/api/v1/auth/verify-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ token }),
    });

    const data = (await response.json()) as ApiResponse<{ message: string }>;

    if (!response.ok) {
      return data;
    }

    return data;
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
