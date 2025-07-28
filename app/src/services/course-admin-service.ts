import type { CourseCreateFormValues } from '@/app/(admin)/dashboard/courses/_components/forms/schema';
import type { CourseFormData } from '@/hooks/course-form/schema';
import { type ApiClientResponse, apiClient } from '@/lib/api';
import type {
  Course,
  CourseInfoData,
  CourseResponse,
  PricingData,
} from '@/types';
import { COURSE_ADMIN_BASE_PATH } from './constants';

type ReadonlyCourse = Readonly<Course>;
type ReadonlyCourseFormValues = Readonly<CourseCreateFormValues>;

// Curriculum Management Types
export interface CurriculumUpdateData {
  chapters: Array<{
    id?: string;
    title: string;
    description?: string;
    displayOrder: number;
    lessons: Array<{
      id?: string;
      title: string;
      description?: string;
      contentType: 'VIDEO' | 'DOCUMENT';
      displayOrder: number;
      isFreePreview: boolean;
      resources: Array<{
        id?: string;
        type: 'INTERNAL' | 'EXTERNAL';
        title: string;
        assetId?: string;
        externalUrl?: string;
      }>;
    }>;
  }>;
}

export const getAdminCourseById = async (
  courseId: string,
  headers?: HeadersInit
): Promise<ApiClientResponse<CourseResponse>> => {
  try {
    const response = await apiClient(`${COURSE_ADMIN_BASE_PATH}/${courseId}`, {
      method: 'GET',
      cache: 'no-store',
      headers,
    });
    if (response.data) {
      return {
        data: response.data as unknown as CourseResponse,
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
      error: error instanceof Error ? error.message : 'Failed to fetch course',
      status: 500,
      success: false,
    };
  }
};

/**
 * Creates a new course
 * @param data - Course creation data
 * @returns Created course
 */
export const createCourse = async (
  data: Pick<
    ReadonlyCourseFormValues,
    'title' | 'categoryId' | 'subtitle' | 'level'
  >
): Promise<ApiClientResponse<ReadonlyCourse>> => {
  const response = await apiClient<ReadonlyCourse>(COURSE_ADMIN_BASE_PATH, {
    method: 'POST',
    body: data,
    cache: 'no-store',
  });
  return response;
};

/**
 * Deletes a course (soft delete)
 * @param id - Course ID
 * @returns Success response
 */
export const deleteCourse = async (
  id: string
): Promise<ApiClientResponse<void>> => {
  return await apiClient<void>(`${COURSE_ADMIN_BASE_PATH}/${id}`, {
    method: 'DELETE',
  });
};

/**
 * Permanently deletes a course (hard delete)
 * @param id - Course ID
 * @returns Success response
 */
export const hardDeleteCourse = async (
  id: string
): Promise<ApiClientResponse<void>> => {
  return await apiClient<void>(`${COURSE_ADMIN_BASE_PATH}/${id}/hard`, {
    method: 'DELETE',
  });
};

export const updateCourseInfo = async (
  courseId: string,
  data: CourseInfoData,
  headers?: HeadersInit
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
): Promise<ApiClientResponse<CourseResponse>> => {
  try {
    // Transform client data to a server-friendly format, only including
    // fields that have valid data to prevent validation errors on draft saves.
    const serverData: Record<string, unknown> = {};

    if (data.title?.trim()) {
      serverData.title = data.title.trim();
    }
    if (data.slug?.trim()) {
      serverData.slug = data.slug.trim();
    }
    if (data.subtitle?.trim()) {
      serverData.subtitle = data.subtitle.trim();
    }
    // The description has a minimum length requirement on the backend.
    if (data.description && data.description.trim().length >= 100) {
      serverData.description = data.description.trim();
    }
    if (data.level) {
      serverData.level = data.level;
    }
    if (data.language) {
      serverData.language = data.language;
    }
    if (data.category) {
      serverData.categoryId = data.category;
    }

    // Filter out empty strings from learning objectives and ensure minimum count.
    const objectives = data.learningObjectives?.filter(
      (obj) => obj.trim() !== ''
    );
    if (objectives && objectives.length >= 3) {
      serverData.learningObjectives = objectives;
    }

    // Prerequisites can be an empty array.
    if (data.prerequisites) {
      serverData.prerequisites = data.prerequisites.filter(
        (req) => req.trim() !== ''
      );
    }

    // Handle thumbnail asset
    if (data.thumbnail) {
      if (
        typeof data.thumbnail === 'object' &&
        !(data.thumbnail instanceof File) &&
        'id' in data.thumbnail &&
        data.thumbnail.id
      ) {
        serverData.thumbnailId = data.thumbnail.id;
      }
    } else if (data.thumbnail === null) {
      serverData.thumbnailId = null;
    }

    // Handle promo video asset
    if (data.promoVideo) {
      if (
        typeof data.promoVideo === 'object' &&
        !(data.promoVideo instanceof File) &&
        'id' in data.promoVideo &&
        data.promoVideo.id
      ) {
        serverData.promoVideoId = data.promoVideo.id;
      }
    } else if (data.promoVideo === null) {
      serverData.promoVideoId = null;
    }

    // Remove undefined fields before sending.
    const cleanData = Object.fromEntries(
      Object.entries(serverData).filter(([_, value]) => value !== undefined)
    );

    return await apiClient(`${COURSE_ADMIN_BASE_PATH}/${courseId}/info`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      body: cleanData,
    });
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error ? error.message : 'Failed to update course info',
      errorDetails: null,
      status: 500,
      success: false,
    };
  }
};

export const updateCoursePricing = async (
  courseId: string,
  data: PricingData,
  headers?: HeadersInit
): Promise<ApiClientResponse<CourseResponse>> => {
  try {
    // Transform client pricing data to server format
    const serverData: Record<string, unknown> = {};

    if (data.isFree) {
      // For free courses: clear all pricing
      serverData.price = 0;
      serverData.salePrice = null;
      serverData.salePriceEndDate = null;
    } else {
      // For paid courses: set price and optional sale pricing
      serverData.price = Number(data.basePrice);

      if (data.hasSalePrice && data.salePrice && Number(data.salePrice) > 0) {
        serverData.salePrice = Number(data.salePrice);

        if (data.saleEndDate && data.saleEndTime) {
          serverData.salePriceEndDate = new Date(
            `${data.saleEndDate}T${data.saleEndTime}:00`
          );
        }
      } else {
        // Explicitly clear sale pricing when not using sale
        serverData.salePrice = null;
        serverData.salePriceEndDate = null;
      }
    }

    return await apiClient(`${COURSE_ADMIN_BASE_PATH}/${courseId}/pricing`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      body: serverData,
    });
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to update course pricing',
      errorDetails: null,
      status: 500,
      success: false,
    };
  }
};

export const updateCourseInstructors = async (
  courseId: string,
  data: CourseFormData['instructor']
): Promise<ApiClientResponse<CourseResponse>> => {
  try {
    const serverData = {
      instructors: data.instructors.map((inst) => ({
        instructorId: inst.instructorId,
        role: inst.role || 'CO_INSTRUCTOR',
        isFeatured: inst.isFeatured || false,
        canEdit: false, // Not handled by UI yet
        canManageQA: false, // Not handled by UI yet
        displayOrder: inst.displayOrder || 0,
      })),
    };

    return await apiClient(
      `${COURSE_ADMIN_BASE_PATH}/${courseId}/instructors`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: serverData,
      }
    );
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to update course instructors',
      errorDetails: null,
      status: 500,
      success: false,
    };
  }
};

export const updateCourseCurriculum = async (
  courseId: string,
  data: CurriculumUpdateData,
  headers?: HeadersInit
): Promise<ApiClientResponse<CourseResponse>> => {
  try {
    return await apiClient(`${COURSE_ADMIN_BASE_PATH}/${courseId}/curriculum`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      body: data as unknown as Record<string, unknown>,
    });
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to update course curriculum',
      errorDetails: null,
      status: 500,
      success: false,
    };
  }
};

export const publishLesson = async (
  courseId: string,
  lessonId: string,
  headers?: HeadersInit
): Promise<ApiClientResponse<unknown>> => {
  try {
    return await apiClient(
      `${COURSE_ADMIN_BASE_PATH}/${courseId}/lessons/${lessonId}/publish`,
      {
        method: 'PATCH',
        headers,
      }
    );
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error ? error.message : 'Failed to publish lesson',
      errorDetails: null,
      status: 500,
      success: false,
    };
  }
};

export const unpublishLesson = async (
  courseId: string,
  lessonId: string,
  headers?: HeadersInit
): Promise<ApiClientResponse<unknown>> => {
  try {
    return await apiClient(
      `${COURSE_ADMIN_BASE_PATH}/${courseId}/lessons/${lessonId}/unpublish`,
      {
        method: 'PATCH',
        headers,
      }
    );
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error ? error.message : 'Failed to unpublish lesson',
      errorDetails: null,
      status: 500,
      success: false,
    };
  }
};

export const updateLessonDocumentContents = async (
  courseId: string,
  lessons: Array<{
    lessonId: string;
    body: string;
    format?: 'html';
    wordCount?: number;
    estimatedReadTime?: number;
  }>
): Promise<ApiClientResponse<CourseResponse>> => {
  try {
    return await apiClient(
      `${COURSE_ADMIN_BASE_PATH}/${courseId}/lessons/content`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: { lessons },
      }
    );
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to update lesson content',
      errorDetails: null,
      status: 500,
      success: false,
    };
  }
};

// Lesson Content Management Types
export interface ContentRemovalImpact {
  canRemove: boolean;
  willChangeStatus: boolean;
  currentStatus: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  targetStatus: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  studentImpact: {
    enrollmentCount: number;
    progressCount: number;
  };
  warnings: string[];
}

export interface ContentRemovalResult {
  success: boolean;
  statusChanged: boolean;
  previousStatus: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  newStatus: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  studentImpact: {
    enrollmentCount: number;
    progressCount: number;
  };
}

/**
 * Get impact preview for lesson content removal
 * @param courseId - Course ID
 * @param lessonId - Lesson ID
 * @param headers - Optional headers
 * @returns Content removal impact information
 */
export const getContentRemovalImpact = async (
  courseId: string,
  lessonId: string,
  headers?: HeadersInit
): Promise<ApiClientResponse<ContentRemovalImpact>> => {
  try {
    return await apiClient(
      `${COURSE_ADMIN_BASE_PATH}/${courseId}/lessons/${lessonId}/content/removal-impact`,
      {
        method: 'GET',
        headers,
      }
    );
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to get content removal impact',
      errorDetails: null,
      status: 500,
      success: false,
    };
  }
};

/**
 * Remove video content from a lesson
 * @param courseId - Course ID
 * @param lessonId - Lesson ID
 * @param headers - Optional headers
 * @returns Content removal result
 */
export const removeLessonVideoContent = async (
  courseId: string,
  lessonId: string,
  headers?: HeadersInit
): Promise<ApiClientResponse<ContentRemovalResult>> => {
  try {
    return await apiClient(
      `${COURSE_ADMIN_BASE_PATH}/${courseId}/lessons/${lessonId}/content/video`,
      {
        method: 'DELETE',
        headers,
      }
    );
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to remove lesson video content',
      errorDetails: null,
      status: 500,
      success: false,
    };
  }
};
