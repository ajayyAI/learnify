import { http } from '@/lib/http/fetch-client';
import { handleApiError } from '@/lib/utils/handle-api-response';
import type {
  ApiResponse,
  CreateSectionData,
  ReorderSectionData,
  Section,
  UpdateSectionData,
} from '@learnify/types';

/**
 * Get all sections for a course
 */
export async function getSections(
  courseId: string
): Promise<ApiResponse<Section[]>> {
  try {
    return await http.get<ApiResponse<Section[]>>(
      `/api/v1/courses/${courseId}/sections`
    );
  } catch (error) {
    return handleApiError(error, `/api/v1/courses/${courseId}/sections`, 'GET');
  }
}

/**
 * Get a specific section by ID
 */
export async function getSection(
  courseId: string,
  sectionId: string
): Promise<ApiResponse<Section>> {
  try {
    return await http.get<ApiResponse<Section>>(
      `/api/v1/courses/${courseId}/sections/${sectionId}`
    );
  } catch (error) {
    return handleApiError(
      error,
      `/api/v1/courses/${courseId}/sections/${sectionId}`,
      'GET'
    );
  }
}

/**
 * Create a new section
 */
export async function createSection(
  courseId: string,
  data: CreateSectionData
): Promise<ApiResponse<Section>> {
  try {
    return await http.post<ApiResponse<Section>>(
      `/api/v1/courses/${courseId}/sections`,
      data
    );
  } catch (error) {
    return handleApiError(
      error,
      `/api/v1/courses/${courseId}/sections`,
      'POST'
    );
  }
}

/**
 * Update a section
 */
export async function updateSection(
  courseId: string,
  sectionId: string,
  data: UpdateSectionData
): Promise<ApiResponse<Section>> {
  try {
    return await http.patch<ApiResponse<Section>>(
      `/api/v1/courses/${courseId}/sections/${sectionId}`,
      data
    );
  } catch (error) {
    return handleApiError(
      error,
      `/api/v1/courses/${courseId}/sections/${sectionId}`,
      'PATCH'
    );
  }
}

/**
 * Delete a section
 */
export async function deleteSection(
  courseId: string,
  sectionId: string
): Promise<ApiResponse<void>> {
  try {
    return await http.delete<ApiResponse<void>>(
      `/api/v1/courses/${courseId}/sections/${sectionId}`
    );
  } catch (error) {
    return handleApiError(
      error,
      `/api/v1/courses/${courseId}/sections/${sectionId}`,
      'DELETE'
    );
  }
}

/**
 * Reorder sections
 */
export async function reorderSection(
  courseId: string,
  data: ReorderSectionData
): Promise<ApiResponse<void>> {
  try {
    return await http.patch<ApiResponse<void>>(
      `/api/v1/courses/${courseId}/sections/reorder`,
      data
    );
  } catch (error) {
    return handleApiError(
      error,
      `/api/v1/courses/${courseId}/sections/reorder`,
      'PATCH'
    );
  }
}

/**
 * Publish a section
 */
export async function publishSection(
  courseId: string,
  sectionId: string
): Promise<ApiResponse<void>> {
  try {
    return await http.post<ApiResponse<void>>(
      `/api/v1/courses/${courseId}/sections/${sectionId}/publish`
    );
  } catch (error) {
    return handleApiError(
      error,
      `/api/v1/courses/${courseId}/sections/${sectionId}/publish`,
      'POST'
    );
  }
}

/**
 * Unpublish a section
 */
export async function unpublishSection(
  courseId: string,
  sectionId: string
): Promise<ApiResponse<void>> {
  try {
    return await http.post<ApiResponse<void>>(
      `/api/v1/courses/${courseId}/sections/${sectionId}/unpublish`
    );
  } catch (error) {
    return handleApiError(
      error,
      `/api/v1/courses/${courseId}/sections/${sectionId}/unpublish`,
      'POST'
    );
  }
}
