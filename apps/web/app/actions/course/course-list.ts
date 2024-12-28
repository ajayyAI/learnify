'use server';

import { ApiError as HttpApiError } from '@/lib/http/errors';
import { http } from '@/lib/http/fetch-client';
import type { ApiResponse } from '@learnify/types';
import type { CourseListResponse } from '@learnify/types';
import { ErrorCode } from '@learnify/types';

export interface PageProps {
  searchParams: {
    page?: string;
    search?: string;
    sort?: string;
  };
}

export async function getCourses(
  params: string
): Promise<ApiResponse<CourseListResponse>> {
  try {
    return await http.get<ApiResponse<CourseListResponse>>(
      `/api/v1/courses/public?${params}`
    );
  } catch (error) {
    if (error instanceof HttpApiError) {
      // Handle specific API errors
      switch (error.status) {
        case 404:
          return {
            success: false,
            error: {
              code: ErrorCode.NOT_FOUND,
              message: 'No courses found.',
            },
            meta: {
              timestamp: new Date().toISOString(),
              requestId: 'client-error',
              path: '/api/v1/courses/public',
              method: 'GET',
              statusCode: 404,
              processingTime: 0,
            },
          };
        default:
          return error.data as ApiResponse<CourseListResponse>;
      }
    }

    // Handle network or unknown errors
    return {
      success: false,
      error: {
        code: ErrorCode.NETWORK_ERROR,
        message: 'Failed to connect to the server. Please try again.',
      },
      meta: {
        timestamp: new Date().toISOString(),
        requestId: 'client-error',
        path: '/api/v1/courses/public',
        method: 'GET',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}
