'use server';

import { http } from '@/lib/http/fetch-client';
import { ApiError as HttpApiError } from '@/lib/http/errors';
import { createSession } from '@/lib/session';
import type { LoginFormData } from '@/lib/validations/auth';
import type { ApiResponse, LoginResponseData } from '@learnify/types';
import { ErrorCode } from '@learnify/types';

export async function signIn(
  formData: LoginFormData
): Promise<ApiResponse<LoginResponseData>> {
  try {
    const { email, password } = formData;
    const response = await http.post<ApiResponse<LoginResponseData>>(
      '/api/v1/auth/login',
      {
        email,
        password,
      }
    );

    // Create session with tokens if login successful
    if (response.success && response.data?.tokens) {
      await createSession({
        user: {
          id: response.data.user.id,
          name: response.data.user.name,
          role: response.data.user.role,
        },
        accessToken: response.data.tokens.accessToken,
        refreshToken: response.data.tokens.refreshToken,
      });
    }

    return response;
  } catch (error) {
    if (error instanceof HttpApiError && error.data) {
      return error.data as ApiResponse<LoginResponseData>;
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
        path: '/api/v1/auth/login',
        method: 'POST',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}
