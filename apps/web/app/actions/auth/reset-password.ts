'use server';

import { http } from '@/lib/http/fetch-client';
import type { ResetPasswordData } from '@/lib/validations/auth';
import type { ApiResponse } from '@learnify/types/src/api/response';
import { ApiError as HttpApiError } from '@/lib/http/errors';
import { ErrorCode } from '@learnify/types/src';

type ResetPasswordResponse = ApiResponse<{ message: string }>;

export async function initiatePasswordReset(
  email: string
): Promise<ResetPasswordResponse> {
  try {
    return await http.post<ResetPasswordResponse>(
      '/api/v1/auth/password/reset/initiate',
      { email }
    );
  } catch (error) {
    if (error instanceof HttpApiError && error.data) {
      return error.data as ResetPasswordResponse;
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
        path: '/api/v1/auth/password/reset/initiate',
        method: 'POST',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}

export async function completePasswordReset(
  data: ResetPasswordData
): Promise<ResetPasswordResponse> {
  try {
    return await http.post<ResetPasswordResponse>(
      '/api/v1/auth/password/reset/complete',
      data
    );
  } catch (error) {
    if (error instanceof HttpApiError && error.data) {
      return error.data as ResetPasswordResponse;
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
        path: '/api/v1/auth/password/reset/complete',
        method: 'POST',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}
