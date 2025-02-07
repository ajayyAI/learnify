import { http } from '@/lib/http/fetch-client';
import { handleApiError } from '@/lib/utils/handle-api-response';
import type {
  ApiResponse,
  Content,
  CreateContentData,
  ReorderContentData,
  UpdateContentData,
} from '@learnify/types/src';

export async function createContent(
  sectionId: string,
  data: CreateContentData
): Promise<ApiResponse<Content>> {
  try {
    return await http.post<ApiResponse<Content>>(
      `/api/v1/sections/${sectionId}/contents`,
      data
    );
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
  data: Partial<UpdateContentData>
): Promise<ApiResponse<Content>> {
  try {
    return await http.patch<ApiResponse<Content>>(
      `/api/v1/sections/${sectionId}/contents/${contentId}`,
      data
    );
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
    return await http.delete<ApiResponse<void>>(
      `/api/v1/sections/${sectionId}/contents/${contentId}`
    );
  } catch (error) {
    return handleApiError(
      error,
      `/api/v1/sections/${sectionId}/contents/${contentId}`,
      'DELETE'
    );
  }
}

export async function reorderContent(
  sectionId: string,
  data: ReorderContentData
): Promise<ApiResponse<void>> {
  try {
    return await http.patch<ApiResponse<void>>(
      `/api/v1/sections/${sectionId}/contents/reorder`,
      data
    );
  } catch (error) {
    return handleApiError(
      error,
      `/api/v1/sections/${sectionId}/contents/reorder`,
      'PATCH'
    );
  }
}

export async function publishContent(
  sectionId: string,
  contentId: string
): Promise<ApiResponse<void>> {
  try {
    return await http.post<ApiResponse<void>>(
      `/api/v1/sections/${sectionId}/contents/${contentId}/publish`
    );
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
    return await http.post<ApiResponse<void>>(
      `/api/v1/sections/${sectionId}/contents/${contentId}/unpublish`
    );
  } catch (error) {
    return handleApiError(
      error,
      `/api/v1/sections/${sectionId}/contents/${contentId}/unpublish`,
      'POST'
    );
  }
}
