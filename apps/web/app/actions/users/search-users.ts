'use server';
import { ApiError as HttpApiError } from '@/lib/http/errors';
import { fetchClient } from '@/lib/http/fetch-client';
import type { ApiResponse, TUser } from '@learnify/types';
import { ErrorCode } from '@learnify/types';
import { z } from 'zod';

const searchUsersSchema = z.object({
  query: z.string().min(1),
});

type SearchUsersResponse = ApiResponse<{
  items: TUser[];
}>;

export async function searchUsers(
  formData: z.infer<typeof searchUsersSchema>
): Promise<SearchUsersResponse> {
  try {
    const { query } = searchUsersSchema.parse(formData);

    const response = await fetchClient(
      `/api/v1/users/search?query=${encodeURIComponent(query)}`
    );
    return response;
  } catch (error) {
    if (error instanceof HttpApiError && error.data) {
      return error.data as SearchUsersResponse;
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
        path: '/api/v1/users/search',
        method: 'GET',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}
