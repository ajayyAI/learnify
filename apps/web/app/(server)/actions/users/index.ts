'use server';

import { http } from '@/lib/http/fetch-client';
import {
  type ApiResponse,
  type InstructorSearchResult,
  type User,
  UserRole,
} from '@learnify/types';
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
      `/api/v1/users/${userId}`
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
        path: `/api/v1/users/${userId}`,
        method: 'GET',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}

export type UserParams = {
  page?: number;
  limit?: number;
  search?: string;
  role?: UserRole;
};

export async function getUsers(
  params: UserParams = {}
): Promise<ApiResponse<{ items: User[] }>> {
  const { page = 1, limit = 10, search, role } = params;
  const searchParams = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
  });

  if (search) {
    searchParams.append('search', search);
  }
  if (role) {
    searchParams.append('role', role);
  }

  try {
    const response = await http.get<ApiResponse<{ items: User[] }>>(
      `/api/v1/users?${searchParams.toString()}`
    );
    return response;
  } catch (error) {
    return {
      success: false,
      error: {
        message:
          error instanceof Error ? error.message : 'Failed to fetch users',
        code: 'NETWORK_ERROR',
      },
      meta: {
        timestamp: new Date().toISOString(),
        requestId: 'client-error',
        path: '/api/v1/users',
        method: 'GET',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}

export async function updateUser(
  id: string,
  data: { role: UserRole }
): Promise<ApiResponse<User>> {
  try {
    if (data.role === UserRole.ADMIN) {
      return {
        success: false,
        error: {
          message: 'You do not have permission to update user role to ADMIN',
          code: 'INSUFFICIENT_PERMISSIONS',
        },
        meta: {
          timestamp: new Date().toISOString(),
          requestId: 'client-error',
          path: `/api/v1/users/${id}`,
          method: 'PATCH',
          statusCode: 403,
          processingTime: 0,
        },
      };
    }

    const response = await http.patch<ApiResponse<User>>(
      `/api/v1/users/${id}`,
      data
    );
    return response;
  } catch (error) {
    return {
      success: false,
      error: {
        message:
          error instanceof Error ? error.message : 'Failed to update user',
        code: 'NETWORK_ERROR',
      },
      meta: {
        timestamp: new Date().toISOString(),
        requestId: 'client-error',
        path: `/api/v1/users/${id}`,
        method: 'PATCH',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}
