'use server';

import { initializeSession } from '@/app/(server)/actions/auth/session';
import { CLIENT_CONSTANTS } from '@/lib/constants/client';
import { ApiError as HttpApiError } from '@/lib/http/errors';
import type { LoginFormData } from '@/lib/validations/auth';
import type { ApiResponse, LoginResponseData } from '@learnify/types';
import { ErrorCode } from '@learnify/types';

export async function signIn(
  formData: LoginFormData
): Promise<ApiResponse<LoginResponseData>> {
  try {
    const { email, password } = formData;

    // Make direct fetch call for login to bypass token refresh
    const response = await fetch(
      `${CLIENT_CONSTANTS.BACKEND_URL}/api/v1/auth/login`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      }
    );

    const data = (await response.json()) as ApiResponse<LoginResponseData>;

    // Create session with tokens if login successful
    if (data.success && data.data?.tokens) {
      await initializeSession({
        user: {
          id: data.data.user.id,
          name: data.data.user.name,
          role: data.data.user.role,
          email: data.data.user.email,
          image: data.data.user.image,
        },
        accessToken: data.data.tokens.accessToken,
        refreshToken: data.data.tokens.refreshToken,
      });
    }

    return data;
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
