'use server';

import { http } from '@/lib/http/fetch-client';
import type { ResetPasswordData } from '@/lib/validations/auth';
import type { ApiResponse } from '@learnify/types/src/api/response';

type ResetPasswordResponse = ApiResponse<{ message: string }>;

export async function initiatePasswordReset(
  email: string
): Promise<ResetPasswordResponse> {
  try {
    return await http.post<ResetPasswordResponse>(
      '/api/v1/auth/password/reset/initiate',
      { email }
    );
  } catch (_error) {
    return {
      success: false,
      error: {
        message: 'Failed to initiate password reset. Please try again.',
        errors: [],
        code: 'BAD_REQUEST',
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
    // biome-ignore lint/suspicious/noExplicitAny: <explanation>
  } catch (error: any) {
    // Handle API error response with potential validation errors
    if (error.response?.data) {
      return {
        success: false,
        error: error.response.data.error || {
          message: 'Failed to reset password. Please try again.',
          errors: error.response.data.errors || [],
          code: 'BAD_REQUEST',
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

    return {
      success: false,
      error: {
        code: 'BAD_REQUEST',
        message: 'Failed to reset password. Please try again.',
        errors: error.response?.data?.errors || [],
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
