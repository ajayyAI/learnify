'use server';

import { http } from '@/lib/http/fetch-client';
import type { ApiResponse, InstructorSearchResult } from '@learnify/types';
import { ErrorCode } from '@learnify/types';
import { z } from 'zod';

const searchUsersSchema = z.object({
  query: z.string().min(1).max(100),
});

type SearchInstructorsResponse = ApiResponse<{
  items: InstructorSearchResult[];
  total: number;
  page: number;
  limit: number;
}>;

export async function searchInstructors(
  formData: z.infer<typeof searchUsersSchema>
): Promise<SearchInstructorsResponse> {
  try {
    const { query } = searchUsersSchema.parse(formData);
    return await http.get<SearchInstructorsResponse>(
      `/api/v1/users/instructors/search?query=${encodeURIComponent(query)}`
    );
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
        path: '/api/v1/users/instructors/search',
        method: 'GET',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}

type GetInstructorProfileResponse = ApiResponse<InstructorSearchResult>;

export async function getInstructorProfile(
  userId: string
): Promise<GetInstructorProfileResponse> {
  try {
    return await http.get<GetInstructorProfileResponse>(
      `/api/v1/users/${userId}/profile`
    );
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
        path: `/api/v1/users/${userId}/profile`,
        method: 'GET',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}
