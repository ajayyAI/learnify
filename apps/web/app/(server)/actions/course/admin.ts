'use server';

import { http } from '@/lib/http/fetch-client';
import { handleApiError } from '@/lib/utils/handle-api-response';
import type {
  ApiResponse,
  Course,
  CourseListResponse,
  CreateCourseData,
  UpdateCourseData,
  UpdateInstructor,
} from '@learnify/types';

// Course actions
export async function createCourse(
  data: CreateCourseData
): Promise<ApiResponse<Course>> {
  try {
    return await http.post<ApiResponse<Course>>('/api/v1/courses', data);
  } catch (error) {
    return handleApiError(error, '/api/v1/courses', 'POST');
  }
}

export async function updateCourse(
  courseId: string,
  data: UpdateCourseData
): Promise<ApiResponse<Course>> {
  try {
    const response = await http.patch<ApiResponse<Course>>(
      `/api/v1/courses/${courseId}`,
      data
    );

    return response;
  } catch (error) {
    return handleApiError(error, `/api/v1/courses/${courseId}`, 'PATCH');
  }
}

export async function updateCourseInstructors(
  courseId: string,
  data: UpdateInstructor[]
): Promise<ApiResponse<Course>> {
  try {
    const response = await http.patch<ApiResponse<Course>>(
      `/api/v1/courses/${courseId}/instructors`,
      data
    );
    return response;
  } catch (error) {
    return handleApiError(
      error,
      `/api/v1/courses/${courseId}/instructors`,
      'PATCH'
    );
  }
}

export async function getCourse(
  courseId: string
): Promise<ApiResponse<Course>> {
  try {
    const response = await http.get<ApiResponse<Course>>(
      `/api/v1/courses/${courseId}`
    );
    return response;
  } catch (error) {
    return handleApiError(error, `/api/v1/courses/${courseId}`, 'GET');
  }
}

export async function getAdminCourses(params?: {
  page?: number;
  limit?: number;
  status?: string;
  categoryId?: number;
  search?: string;
  sort?: string;
}): Promise<ApiResponse<CourseListResponse>> {
  try {
    const searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          searchParams.append(key, value.toString());
        }
      });
    }

    const response = await http.get<ApiResponse<CourseListResponse>>(
      `/api/v1/courses${searchParams.toString() ? `?${searchParams.toString()}` : ''}`
    );
    return response;
  } catch (error) {
    return handleApiError(error, '/api/v1/courses', 'GET');
  }
}

export async function deleteCourse(
  courseId: string
): Promise<ApiResponse<void>> {
  try {
    const response = await http.delete<ApiResponse<void>>(
      `/api/v1/courses/${courseId}`
    );
    return response;
  } catch (error) {
    return handleApiError(error, `/api/v1/courses/${courseId}`, 'DELETE');
  }
}

export async function publishCourse(
  courseId: string
): Promise<ApiResponse<Course>> {
  try {
    const response = await http.post<ApiResponse<Course>>(
      `/api/v1/courses/${courseId}/publish`
    );
    return response;
  } catch (error) {
    return handleApiError(error, `/api/v1/courses/${courseId}/publish`, 'POST');
  }
}

export async function unpublishCourse(
  courseId: string
): Promise<ApiResponse<Course>> {
  try {
    const response = await http.post<ApiResponse<Course>>(
      `/api/v1/courses/${courseId}/unpublish`
    );
    return response;
  } catch (error) {
    return handleApiError(
      error,
      `/api/v1/courses/${courseId}/unpublish`,
      'POST'
    );
  }
}
