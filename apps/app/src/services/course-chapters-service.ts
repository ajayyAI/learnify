import { apiClient } from '@/lib/api/api-client';
import type {
  ApiClientResponse,
  PaginationParams,
  TransformedPaginatedResponse,
} from '@/lib/api/types';
import type { CourseChapter, CourseLesson } from '@/types/course';

const CHAPTERS_BASE_PATH = '/api/v1/chapters';
const LESSONS_BASE_PATH = '/api/v1/lessons';

// Type aliases for immutability
type ReadonlyCourseChapter = Readonly<CourseChapter>;
type ReadonlyCourseLesson = Readonly<CourseLesson>;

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
