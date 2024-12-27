'use server';

import { ApiError as HttpApiError } from '@/lib/http/errors';
import { http } from '@/lib/http/fetch-client';
import type { RegisterFormData } from '@/lib/validations/auth';
import type { ApiResponse, RegisterResponseData } from '@learnify/types';
import { ErrorCode } from '@learnify/types';

export async function signUp(
  formData: RegisterFormData
): Promise<ApiResponse<RegisterResponseData>> {
  try {
    const { name, email, password } = formData;
    return await http.post<ApiResponse<RegisterResponseData>>(
      '/api/v1/auth/register',
      {
        name,
        email,
        password,
      }
    );
  } catch (error) {
    if (error instanceof HttpApiError && error.data) {
      return error.data as ApiResponse<RegisterResponseData>;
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
        path: '/api/v1/auth/register',
        method: 'POST',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}
