'use server';

import { BACKEND_URL } from '@/lib/constants';
import type { RegisterFormData } from '@/lib/validations/auth';
import type { ApiResponse, RegisterResponseData } from '@learnify/types';
import { ErrorCode } from '@learnify/types';

export async function signUp(
  formData: RegisterFormData
): Promise<ApiResponse<RegisterResponseData>> {
  try {
    const { name, email, password } = formData;

    const response = await fetch(`${BACKEND_URL}/api/v1/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, email, password }),
    });

    const data = (await response.json()) as ApiResponse<RegisterResponseData>;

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
        path: '/api/v1/auth/register',
        method: 'POST',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}
