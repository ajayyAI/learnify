'use server';

import { ApiError as HttpApiError } from '@/lib/http/errors';
import { http } from '@/lib/http/fetch-client';
import type { ApiResponse } from '@learnify/types';
import { ErrorCode } from '@learnify/types';

interface ResendVerificationData {
  message: string;
}

interface ResendVerificationParams {
  email: string;
}

export async function resendVerification(
  params: ResendVerificationParams
): Promise<ApiResponse<ResendVerificationData>> {
  try {
    const { email } = params;
    return await http.post<ApiResponse<ResendVerificationData>>(
      '/api/v1/auth/resend-verification',
      { email }
    );
  } catch (error) {
    if (error instanceof HttpApiError && error.data) {
      return error.data as ApiResponse<ResendVerificationData>;
    }

    return {
      success: false,
      error: {
        code: ErrorCode.NETWORK_ERROR,
        message: 'Failed to connect to the server. Please try again.',
      },
      meta: {
        timestamp: new Date().toISOString(),
        requestId: 'client-error',
        path: '/api/v1/auth/resend-verification',
        method: 'POST',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}
