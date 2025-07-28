import { type ApiClientResponse, apiClient } from '@/lib/api';
import { COURSE_ADMIN_BASE_PATH } from './constants';

export interface CourseValidationError {
  field: string;
  message: string;
  code: string;
}

export interface CourseValidationWarning {
  field: string;
  message: string;
  code: string;
}

export interface CourseValidationResult {
  isValid: boolean;
  errors: CourseValidationError[];
  warnings: CourseValidationWarning[];
}

export interface PublishCourseResponse {
  course: Record<string, unknown>; // Transformed course response
  validation: CourseValidationResult;
}

/**
 * Publish a course
 * @param courseId - Course ID to publish
 * @returns Published course with validation results
 */
export const publishCourse = async (
  courseId: string,
  headers?: HeadersInit
): Promise<ApiClientResponse<PublishCourseResponse>> => {
  try {
    return await apiClient(`${COURSE_ADMIN_BASE_PATH}/${courseId}/publish`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    });
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error ? error.message : 'Failed to publish course',
      errorDetails: null,
      status: 500,
      success: false,
    };
  }
};

/**
 * Unpublish a course (set back to draft)
 * @param courseId - Course ID to unpublish
 * @returns Updated course
 */
export const unpublishCourse = async (
  courseId: string,
  headers?: HeadersInit
): Promise<ApiClientResponse<Record<string, unknown>>> => {
  try {
    return await apiClient(`${COURSE_ADMIN_BASE_PATH}/${courseId}/unpublish`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    });
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error ? error.message : 'Failed to unpublish course',
      errorDetails: null,
      status: 500,
      success: false,
    };
  }
};

/**
 * Validate course for publishing
 * @param courseId - Course ID to validate
 * @returns Validation result
 */
export const validateCourseForPublishing = async (
  courseId: string,
  headers?: HeadersInit
): Promise<ApiClientResponse<CourseValidationResult>> => {
  try {
    return await apiClient(`${COURSE_ADMIN_BASE_PATH}/${courseId}/validate`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    });
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error ? error.message : 'Failed to validate course',
      errorDetails: null,
      status: 500,
      success: false,
    };
  }
};
