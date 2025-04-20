import {
  type ApiClientResponse,
  type PaginationParams,
  type TransformedPaginatedResponse,
  apiClient,
} from '@/lib/api';
import type { BaseCourseLesson } from '@/types';
import type { AssetSummary, Resource } from '@learnify/types';
import { CHAPTERS_BASE_PATH, LESSONS_BASE_PATH } from './constants';

type ReadonlyCourseLesson = Readonly<BaseCourseLesson>;

type DetailedCourseLesson = ReadonlyCourseLesson & {
  resources?: Readonly<Resource>[];
  media?: Readonly<AssetSummary>[];
};

/**
 * Retrieves details for a single lesson
 * @param lessonId - Lesson ID
 * @param params - Optional parameters to include related data
 * @returns Lesson details
 */
export const getLesson = async (
  lessonId: string,
  params?: {
    includeResources?: boolean;
    includeMedia?: boolean;
  }
): Promise<ApiClientResponse<DetailedCourseLesson>> => {
  if (!lessonId) {
    return {
      data: null,
      error: 'Lesson ID is required',
      status: 400,
      success: false,
    };
  }
  try {
    const response = await apiClient<DetailedCourseLesson>(
      `${LESSONS_BASE_PATH}/${lessonId}`,
      {
        params: params,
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
 * Retrieves all lessons for a chapter
 * @param chapterId - Chapter ID
 * @param params - Pagination parameters
 * @returns Paginated list of lessons
 */
export const getChapterLessons = async (
  chapterId: string,
  params?: PaginationParams
): Promise<
  ApiClientResponse<TransformedPaginatedResponse<ReadonlyCourseLesson>>
> => {
  try {
    const response = await apiClient<{
      items: ReadonlyCourseLesson[];
      meta: {
        pagination: TransformedPaginatedResponse<ReadonlyCourseLesson>['pagination'];
      };
    }>(`${CHAPTERS_BASE_PATH}/${chapterId}/lessons`, { params });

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
 * Creates a new lesson for a chapter
 * @param chapterId - Chapter ID
 * @param data - Lesson creation data
 * @returns Created lesson
 */
export const createChapterLesson = async (
  chapterId: string,
  data: {
    title: string;
    contentType: string;
    description?: string;
    content?: object;
    durationSeconds?: number;
    displayOrder?: number;
    isFreePreview?: boolean;
  }
): Promise<ApiClientResponse<ReadonlyCourseLesson>> => {
  try {
    const response = await apiClient<ReadonlyCourseLesson>(LESSONS_BASE_PATH, {
      method: 'POST',
      body: {
        ...data,
        chapterId,
      },
    });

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
 * Updates an existing lesson
 * @param lessonId - Lesson ID
 * @param data - Lesson update data
 * @returns Updated lesson
 */
export const updateLesson = async (
  lessonId: string,
  data: Partial<{
    title: string;
    description: string;
    content: object;
    durationSeconds: number;
    displayOrder: number;
    isFreePreview: boolean;
  }>
): Promise<ApiClientResponse<ReadonlyCourseLesson>> => {
  try {
    const response = await apiClient<ReadonlyCourseLesson>(
      `${LESSONS_BASE_PATH}/${lessonId}`,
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
 * Deletes a lesson
 * @param lessonId - Lesson ID
 * @returns Success response
 */
export const deleteLesson = async (
  lessonId: string
): Promise<ApiClientResponse<void>> => {
  try {
    const response = await apiClient<void>(`${LESSONS_BASE_PATH}/${lessonId}`, {
      method: 'DELETE',
    });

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
 * Reorders a lesson
 * @param lessonId - Lesson ID
 * @param chapterId - Chapter ID
 * @param newDisplayOrder - New display order for the lesson
 * @returns Success response
 */
export const reorderLesson = async (
  lessonId: string,
  chapterId: string,
  newDisplayOrder: number
): Promise<ApiClientResponse<ReadonlyCourseLesson>> => {
  try {
    const response = await apiClient<ReadonlyCourseLesson>(
      `${LESSONS_BASE_PATH}/reorder`,
      {
        method: 'POST',
        body: {
          lessonId,
          chapterId,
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

/**
 * Updates lesson progress
 * @param lessonId - Lesson ID
 * @param enrollmentId - Enrollment ID
 * @param data - Progress update data
 * @returns Success response
 */
export const updateLessonProgress = async (
  lessonId: string,
  data: {
    enrollmentId: string;
    progressPercentage?: number;
    isCompleted?: boolean;
    timeSpentSeconds?: number;
    watchedSeconds?: number;
    lastPositionSeconds?: number;
  }
): Promise<ApiClientResponse<void>> => {
  try {
    const response = await apiClient<void>(
      `${LESSONS_BASE_PATH}/${lessonId}/progress`,
      {
        method: 'PATCH',
        body: data,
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
 * Marks a lesson as complete
 * @param lessonId - Lesson ID
 * @param enrollmentId - Enrollment ID
 * @returns Success response
 */
export const completeLessonProgress = async (
  lessonId: string,
  enrollmentId: string
): Promise<ApiClientResponse<void>> => {
  try {
    const response = await apiClient<void>(
      `${LESSONS_BASE_PATH}/${lessonId}/complete`,
      {
        method: 'PATCH',
        body: { enrollmentId },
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
 * Updates the status of a lesson
 * @param lessonId - Lesson ID
 * @param status - New status (DRAFT, PUBLISHED, etc.)
 * @returns Updated lesson
 */
export const updateLessonStatus = async (
  lessonId: string,
  status: string
): Promise<ApiClientResponse<ReadonlyCourseLesson>> => {
  try {
    const response = await apiClient<ReadonlyCourseLesson>(
      `${LESSONS_BASE_PATH}/${lessonId}/status`,
      {
        method: 'PATCH',
        body: { status },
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
