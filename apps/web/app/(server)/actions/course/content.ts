import { http } from '@/lib/http/fetch-client';
import { handleApiError } from '@/lib/utils/handle-api-response';
import type {
  ApiResponse,
  Content,
  CreateContentData,
  UpdateContentData,
} from '@learnify/types/src';

// Content actions
export async function createContent(
  courseId: string,
  sectionId: string,
  data: CreateContentData
): Promise<ApiResponse<Content>> {
  try {
    return await http.post<ApiResponse<Content>>(
      `/api/v1/courses/${courseId}/sections/${sectionId}/contents`,
      data
    );
  } catch (error) {
    return handleApiError(
      error,
      `/api/v1/courses/${courseId}/sections/${sectionId}/contents`,
      'POST'
    );
  }
}

export async function updateContent(
  courseId: string,
  sectionId: string,
  contentId: string,
  data: UpdateContentData
): Promise<ApiResponse<Content>> {
  try {
    return await http.patch<ApiResponse<Content>>(
      `/api/v1/courses/${courseId}/sections/${sectionId}/contents/${contentId}`,
      data
    );
  } catch (error) {
    return handleApiError(
      error,
      `/api/v1/courses/${courseId}/sections/${sectionId}/contents/${contentId}`,
      'PATCH'
    );
  }
}

export async function deleteContent(
  courseId: string,
  sectionId: string,
  contentId: string
): Promise<ApiResponse<void>> {
  try {
    return await http.delete<ApiResponse<void>>(
      `/api/v1/courses/${courseId}/sections/${sectionId}/contents/${contentId}`
    );
  } catch (error) {
    return handleApiError(
      error,
      `/api/v1/courses/${courseId}/sections/${sectionId}/contents/${contentId}`,
      'DELETE'
    );
  }
}

export async function publishContent(
  courseId: string,
  sectionId: string,
  contentId: string
): Promise<ApiResponse<void>> {
  try {
    return await http.post<ApiResponse<void>>(
      `/api/v1/courses/${courseId}/sections/${sectionId}/contents/${contentId}/publish`
    );
  } catch (error) {
    return handleApiError(
      error,
      `/api/v1/courses/${courseId}/sections/${sectionId}/contents/${contentId}/publish`,
      'POST'
    );
  }
}

export async function unpublishContent(
  courseId: string,
  sectionId: string,
  contentId: string
): Promise<ApiResponse<void>> {
  try {
    return await http.post<ApiResponse<void>>(
      `/api/v1/courses/${courseId}/sections/${sectionId}/contents/${contentId}/unpublish`
    );
  } catch (error) {
    return handleApiError(
      error,
      `/api/v1/courses/${courseId}/sections/${sectionId}/contents/${contentId}/unpublish`,
      'POST'
    );
  }
}
