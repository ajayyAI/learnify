import { apiClient } from '@/lib/api/api-client';
import type { ApiClientResponse } from '@/lib/api/types';
import type {
  CourseDetails,
  CourseStructure,
  LastAccessedLesson,
  LessonDetails,
  UpdateLessonProgressRequest,
  UserProgress,
} from '@/types';
import { COURSE_BASE_PATH } from './constants';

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
export const updateProgress = async (
  lessonId: string,
  data: UpdateLessonProgressRequest
): Promise<ApiClientResponse<null>> => {
  try {
    const response = await apiClient<null>(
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

/**
 * Retrieves the last accessed lesson ID for a course
 * For authenticated users: Returns their last accessed lesson
 * For unauthenticated users: Returns the first lesson of the course
 *
 * @param slug - Course slug
 * @param requestOptions - Additional request options like headers
 * @returns The lesson ID to redirect to, or null if not found
 */
export const getLastAccessedLessonId = async (
  slug: string,
  requestOptions?: { headers?: Record<string, string> }
): Promise<string | null> => {
  try {
    const response = await apiClient<LastAccessedLesson>(
      `${COURSE_BASE_PATH}/${slug}/last-accessed-lesson`,
      {
        headers: requestOptions?.headers,
      }
    );

    return response.success && response.data ? response.data.lessonId : null;
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: <explanation>
    console.error('Error getting last accessed lesson:', error);
    return null;
  }
};
