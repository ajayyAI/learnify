'use server';

import { fetchClient } from '@/lib/http/fetch-client';
import type { ApiResponse, TUser } from '@learnify/types/src';

type GetUserProfileResponse = ApiResponse<TUser>;

export async function getUserProfile(
  userId: string
): Promise<GetUserProfileResponse> {
  try {
    const response = await fetchClient(`/api/v1/users/${userId}/profile`);
    return response;
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: <explanation>
    console.error('Error fetching user profile:', error);
    return {
      success: false,
      error: {
        code: 'NETWORK_ERROR',
        message: 'Failed to connect to the server. Please try again.',
      },
      meta: {
        timestamp: new Date().toISOString(),
        requestId: 'client-error',
        path: `/api/users/${userId}/profile`,
        method: 'GET',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}
