import { type ApiClientResponse, apiClient } from '@/lib/api';
import type { CourseResponse } from '@/types';
import { ADMIN_BASE_PATH } from './constants';

export const getAdminCourseById = async (
  courseId: string,
  headers?: HeadersInit
): Promise<ApiClientResponse<CourseResponse>> => {
  try {
    return await apiClient(`${ADMIN_BASE_PATH}/courses/${courseId}`, {
      method: 'GET',
      cache: 'no-store',
      headers,
    });
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Failed to fetch course',
      errorDetails: null,
      status: 500,
      success: false,
    };
  }
};
