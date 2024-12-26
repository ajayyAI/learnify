'use server';

import { createSession } from '@/lib/session';
import type { LoginFormData } from '@/lib/validations/auth';
import { env } from '@learnify/env';
import {
  type ApiResponse,
  ErrorCode,
  type LoginResponseData,
} from '@learnify/types';

export async function signIn(
  formData: LoginFormData
): Promise<ApiResponse<LoginResponseData>> {
  try {
    const { email, password } = formData;

    const response = await fetch(
      `${env.NEXT_PUBLIC_BACKEND_URL}/api/v1/auth/login`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      }
    );

    const data = (await response.json()) as ApiResponse<LoginResponseData>;

    if (!response.ok) {
      return data;
    }

    // Create session with tokens if login successful
    if (data.success && data.data?.tokens) {
      await createSession({
        user: {
          id: data.data.user.id,
          name: data.data.user.name,
          role: data.data.user.role,
        },
        accessToken: data.data.tokens.accessToken,
        refreshToken: data.data.tokens.refreshToken,
      });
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
        path: '/api/v1/auth/login',
        method: 'POST',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}
