import { apiClient } from '@/lib/api/api-client';
import type { ApiClientResponse } from '@/lib/api/types';
import type {
  CourseDetails,
  CourseMetadata,
  CourseStructure,
  LessonDetails,
  UpdateLessonProgressRequest,
  UpdateLessonProgressResponse,
  UserProgress,
} from '@learnify/types';
import { COURSE_BASE_PATH } from './constants';

/**
 * Retrieves course metadata - lightweight course information
 *
 * @param slug - Course slug
 * @param requestOptions - Additional request options like headers
 * @returns Basic course information
 */
export const getCourseMetadata = async (
  slug: string,
  requestOptions?: { headers?: Record<string, string> }
): Promise<ApiClientResponse<CourseMetadata>> => {
  return await apiClient<CourseMetadata>(
    `${COURSE_BASE_PATH}/${slug}/metadata`,
    {
      headers: requestOptions?.headers,
    }
  );
};

/**
 * Retrieves detailed course information
 *
 * @param slug - Course slug
 * @param requestOptions - Additional request options like headers
 * @returns Comprehensive course information
 */
export const getCourseDetails = async (
  slug: string,
  requestOptions?: { headers?: Record<string, string> }
): Promise<ApiClientResponse<CourseDetails>> => {
  return await apiClient<CourseDetails>(`${COURSE_BASE_PATH}/${slug}/details`, {
    headers: requestOptions?.headers,
  });
};

/**
 * Retrieves course structure - chapters and lessons
 *
 * @param slug - Course slug
 * @param requestOptions - Additional request options like headers
 * @returns Course structure with chapters and lesson summaries
 */
export const getCourseStructure = async (
  slug: string,
  requestOptions?: { headers?: Record<string, string> }
): Promise<ApiClientResponse<CourseStructure>> => {
  return await apiClient<CourseStructure>(
    `${COURSE_BASE_PATH}/${slug}/structure`,
    {
      headers: requestOptions?.headers,
    }
  );
};

/**
 * Retrieves detailed lesson information
 *
 * @param lessonId - Lesson ID
 * @param requestOptions - Additional request options like headers
 * @returns Detailed lesson information including content and resources
 */
export const getLessonDetails = async (
  lessonId: string,
  requestOptions?: { headers?: Record<string, string> }
): Promise<ApiClientResponse<LessonDetails>> => {
  return await apiClient<LessonDetails>(
    `${COURSE_BASE_PATH}/lesson/${lessonId}`,
    {
      headers: requestOptions?.headers,
    }
  );
};

/**
 * Retrieves user progress for a course
 *
 * @param courseId - Course ID
 * @param requestOptions - Additional request options like headers
 * @returns User progress information
 */
export const getUserProgress = async (
  courseId: string,
  requestOptions?: { headers?: Record<string, string> }
): Promise<ApiClientResponse<UserProgress>> => {
  return await apiClient<UserProgress>(
    `${COURSE_BASE_PATH}/${courseId}/progress`,
    {
      headers: requestOptions?.headers,
    }
  );
};

/**
 * Updates progress for a specific lesson
 * Server-side validation ensures the user is enrolled in the course
 *
 * @param lessonId - Lesson ID
 * @param data - Progress update data
 * @returns Updated progress data
 */
export const updateLessonProgress = async (
  lessonId: string,
  data: UpdateLessonProgressRequest
): Promise<ApiClientResponse<UpdateLessonProgressResponse>> => {
  try {
    const response = await apiClient<UpdateLessonProgressResponse>(
      `${COURSE_BASE_PATH}/lesson/${lessonId}/progress`,
      {
        method: 'PATCH',
        body: data as Record<string, unknown>,
      }
    );
    return response;
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: <explanation>
    console.error('❌ API ERROR:', error);
    throw error;
  }
};
