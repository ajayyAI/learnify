'use server';

import { http } from '@/lib/http/fetch-client';
import type { ApiResponse, CourseCategory } from '@learnify/types';

export async function getCategories(): Promise<
  ApiResponse<{ items: CourseCategory[] }>
> {
  try {
    const response =
      await http.get<ApiResponse<{ items: CourseCategory[] }>>(
        '/api/v1/categories'
      );
    return response;
  } catch (error) {
    return {
      success: false,
      error: {
        message:
          error instanceof Error ? error.message : 'Failed to fetch categories',
        code: 'NETWORK_ERROR',
      },
      meta: {
        timestamp: new Date().toISOString(),
        requestId: 'client-error',
        path: '/api/v1/categories',
        method: 'GET',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}
