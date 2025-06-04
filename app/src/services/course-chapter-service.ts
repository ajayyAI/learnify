import { apiClient } from '@/lib/api/api-client';
import type {
  ApiClientResponse,
  PaginationParams,
  TransformedPaginatedResponse,
} from '@/lib/api/types';
import type { BaseCourseChapter } from '@/types';
import { CHAPTERS_BASE_PATH } from './constants';

// Type aliases for immutability
type ReadonlyCourseChapter = Readonly<BaseCourseChapter>;

/**
 * Retrieves all chapters for a course
 * @param courseId - Course ID
 * @param params - Pagination parameters
 * @returns Paginated list of chapters
 */
export const getCourseChapters = async (
  courseId: string,
  params?: { includeLessons?: boolean } & PaginationParams
): Promise<
  ApiClientResponse<TransformedPaginatedResponse<ReadonlyCourseChapter>>
> => {
  try {
    const response = await apiClient<{
      items: ReadonlyCourseChapter[];
      meta: {
        pagination: TransformedPaginatedResponse<ReadonlyCourseChapter>['pagination'];
      };
    }>(`${CHAPTERS_BASE_PATH}`, {
      params: {
        courseId,
        ...params,
        includeLessons: params?.includeLessons ?? false,
      },
    });

    if (response.data) {
      return {
        data: {
          items: response.data.items,
          pagination: response.data.meta?.pagination,
        },
        error: null,
        status: response.status,
        success: true,
      };
    }

    return {
      data: null,
      error: response.error,
      status: response.status,
      success: false,
    };
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'An error occurred',
      status: 500,
      success: false,
    };
  }
};

/**
 * Creates a new chapter for a course
 * @param courseId - Course ID
 * @param data - Chapter creation data
 * @returns Created chapter
 */
export const createCourseChapter = async (
  courseId: string,
  data: { title: string; description?: string; displayOrder?: number }
): Promise<ApiClientResponse<ReadonlyCourseChapter>> => {
  try {
    const response = await apiClient<ReadonlyCourseChapter>(
      CHAPTERS_BASE_PATH,
      {
        method: 'POST',
        body: {
          ...data,
          courseId,
        },
      }
    );

    if (response.data) {
      return {
        data: response.data,
        error: null,
        status: response.status,
        success: true,
      };
    }

    return {
      data: null,
      error: response.error,
      status: response.status,
      success: false,
    };
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'An error occurred',
      status: 500,
      success: false,
    };
  }
};

/**
 * Updates an existing chapter
 * @param chapterId - Chapter ID
 * @param data - Chapter update data
 * @returns Updated chapter
 */
export const updateCourseChapter = async (
  chapterId: string,
  data: Partial<{ title: string; description: string; displayOrder: number }>
): Promise<ApiClientResponse<ReadonlyCourseChapter>> => {
  try {
    const response = await apiClient<ReadonlyCourseChapter>(
      `${CHAPTERS_BASE_PATH}/${chapterId}`,
      {
        method: 'PATCH',
        body: data,
      }
    );

    if (response.data) {
      return {
        data: response.data,
        error: null,
        status: response.status,
        success: true,
      };
    }

    return {
      data: null,
      error: response.error,
      status: response.status,
      success: false,
    };
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'An error occurred',
      status: 500,
      success: false,
    };
  }
};

/**
 * Deletes a course chapter
 * @param chapterId - Chapter ID
 * @returns Success response
 */
export const deleteCourseChapter = async (
  chapterId: string
): Promise<ApiClientResponse<void>> => {
  try {
    const response = await apiClient<void>(
      `${CHAPTERS_BASE_PATH}/${chapterId}`,
      {
        method: 'DELETE',
      }
    );

    if (response.success) {
      return {
        data: null,
        error: null,
        status: response.status,
        success: true,
      };
    }

    return {
      data: null,
      error: response.error,
      status: response.status,
      success: false,
    };
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'An error occurred',
      status: 500,
      success: false,
    };
  }
};

/**
 * Reorders a course chapter
 * @param chapterId - Chapter ID
 * @param courseId - Course ID
 * @param newDisplayOrder - New display order for the chapter
 * @returns Success response
 */
export const reorderCourseChapter = async (
  chapterId: string,
  courseId: string,
  newDisplayOrder: number
): Promise<ApiClientResponse<ReadonlyCourseChapter>> => {
  try {
    const response = await apiClient<ReadonlyCourseChapter>(
      `${CHAPTERS_BASE_PATH}/reorder`,
      {
        method: 'POST',
        body: {
          chapterId,
          courseId,
          newDisplayOrder,
        },
      }
    );

    if (response.data) {
      return {
        data: response.data,
        error: null,
        status: response.status,
        success: true,
      };
    }

    return {
      data: null,
      error: response.error,
      status: response.status,
      success: false,
    };
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'An error occurred',
      status: 500,
      success: false,
    };
  }
};
