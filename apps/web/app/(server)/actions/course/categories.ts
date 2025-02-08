'use server';

import { http } from '@/lib/http/fetch-client';
import type { ApiResponse, CourseCategory } from '@learnify/types';

export type CategoryParams = {
  page?: number;
  limit?: number;
  search?: string;
};

export async function getCategories(
  params: CategoryParams = {}
): Promise<ApiResponse<{ items: CourseCategory[] }>> {
  const { page = 1, limit = 10, search } = params;
  const searchParams = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
  });

  if (search) {
    searchParams.append('search', search);
  }

  try {
    const response = await http.get<ApiResponse<{ items: CourseCategory[] }>>(
      `/api/v1/categories?${searchParams.toString()}`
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

export async function createCategory(data: {
  name: string;
  description?: string;
}): Promise<ApiResponse<CourseCategory>> {
  try {
    const response = await http.post<ApiResponse<CourseCategory>>(
      '/api/v1/categories',
      data
    );
    return response;
  } catch (error) {
    return {
      success: false,
      error: {
        message:
          error instanceof Error ? error.message : 'Failed to create category',
        code: 'NETWORK_ERROR',
      },
      meta: {
        timestamp: new Date().toISOString(),
        requestId: 'client-error',
        path: '/api/v1/categories',
        method: 'POST',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}

export async function updateCategory(
  id: number,
  data: {
    name?: string;
    description?: string;
  }
): Promise<ApiResponse<CourseCategory>> {
  try {
    const response = await http.patch<ApiResponse<CourseCategory>>(
      `/api/v1/categories/${id}`,
      data
    );
    return response;
  } catch (error) {
    return {
      success: false,
      error: {
        message:
          error instanceof Error ? error.message : 'Failed to update category',
        code: 'NETWORK_ERROR',
      },
      meta: {
        timestamp: new Date().toISOString(),
        requestId: 'client-error',
        path: `/api/v1/categories/${id}`,
        method: 'PATCH',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}

export async function deleteCategory(
  id: number
): Promise<ApiResponse<CourseCategory>> {
  try {
    const response = await http.delete<ApiResponse<CourseCategory>>(
      `/api/v1/categories/${id}`
    );
    return response;
  } catch (error) {
    return {
      success: false,
      error: {
        message:
          error instanceof Error ? error.message : 'Failed to delete category',
        code: 'NETWORK_ERROR',
      },
      meta: {
        timestamp: new Date().toISOString(),
        requestId: 'client-error',
        path: `/api/v1/categories/${id}`,
        method: 'DELETE',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}
