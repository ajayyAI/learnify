'use server';

import { http } from '@/lib/http/fetch-client';
import type {
  ApiResponse,
  Content,
  Course,
  CourseListResponse,
  CreateContentData,
  CreateCourseData,
  CreateSectionData,
  Instructor,
  Section,
  UpdateContentData,
  UpdateCourseData,
  UpdateSectionData,
} from '@learnify/types';

// Error handling utility
const handleApiError = (
  error: unknown,
  path: string,
  method: string
): ApiResponse<never> => ({
  success: false,
  error: {
    message:
      error instanceof Error ? error.message : 'An unexpected error occurred',
    code: 'NETWORK_ERROR',
  },
  meta: {
    timestamp: new Date().toISOString(),
    requestId: 'client-error',
    path,
    method,
    statusCode: 500,
    processingTime: 0,
  },
});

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
  data: Instructor[]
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

// Section actions
export async function createSection(
  data: CreateSectionData
): Promise<ApiResponse<Section>> {
  try {
    const response = await http.post<ApiResponse<Section>>(
      '/api/v1/sections',
      data
    );
    return response;
  } catch (error) {
    return handleApiError(error, '/api/v1/sections', 'POST');
  }
}

export async function updateSection(
  sectionId: string,
  data: UpdateSectionData
): Promise<ApiResponse<Section>> {
  try {
    const response = await http.patch<ApiResponse<Section>>(
      `/api/v1/sections/${sectionId}`,
      data
    );
    return response;
  } catch (error) {
    return handleApiError(error, `/api/v1/sections/${sectionId}`, 'PATCH');
  }
}

export async function deleteSection(
  sectionId: string
): Promise<ApiResponse<void>> {
  try {
    const response = await http.delete<ApiResponse<void>>(
      `/api/v1/sections/${sectionId}`
    );
    return response;
  } catch (error) {
    return handleApiError(error, `/api/v1/sections/${sectionId}`, 'DELETE');
  }
}

// Content actions
export async function createContent(
  sectionId: string,
  data: CreateContentData
): Promise<ApiResponse<Content>> {
  try {
    const response = await http.post<ApiResponse<Content>>(
      `/api/v1/sections/${sectionId}/contents`,
      data
    );
    return response;
  } catch (error) {
    return handleApiError(
      error,
      `/api/v1/sections/${sectionId}/contents`,
      'POST'
    );
  }
}

export async function updateContent(
  sectionId: string,
  contentId: string,
  data: UpdateContentData
): Promise<ApiResponse<Content>> {
  try {
    const response = await http.patch<ApiResponse<Content>>(
      `/api/v1/sections/${sectionId}/contents/${contentId}`,
      data
    );
    return response;
  } catch (error) {
    return handleApiError(
      error,
      `/api/v1/sections/${sectionId}/contents/${contentId}`,
      'PATCH'
    );
  }
}

export async function deleteContent(
  sectionId: string,
  contentId: string
): Promise<ApiResponse<void>> {
  try {
    const response = await http.delete<ApiResponse<void>>(
      `/api/v1/sections/${sectionId}/contents/${contentId}`
    );
    return response;
  } catch (error) {
    return handleApiError(
      error,
      `/api/v1/sections/${sectionId}/contents/${contentId}`,
      'DELETE'
    );
  }
}

export async function publishContent(
  sectionId: string,
  contentId: string
): Promise<ApiResponse<void>> {
  try {
    const response = await http.post<ApiResponse<void>>(
      `/api/v1/sections/${sectionId}/contents/${contentId}/publish`
    );
    return response;
  } catch (error) {
    return handleApiError(
      error,
      `/api/v1/sections/${sectionId}/contents/${contentId}/publish`,
      'POST'
    );
  }
}

export async function unpublishContent(
  sectionId: string,
  contentId: string
): Promise<ApiResponse<void>> {
  try {
    const response = await http.post<ApiResponse<void>>(
      `/api/v1/sections/${sectionId}/contents/${contentId}/unpublish`
    );
    return response;
  } catch (error) {
    return handleApiError(
      error,
      `/api/v1/sections/${sectionId}/contents/${contentId}/unpublish`,
      'POST'
    );
  }
}
