import { apiClient } from '@/lib/api/api-client';
import type { ApiClientResponse } from '@/lib/api/types';
import type {
  CourseWatchingResponse,
  UpdateLessonProgressRequest,
  UpdateLessonProgressResponse,
} from '@learnify/types';
import { COURSE_WATCHING_BASE_PATH } from './constants';

/**
 * Retrieves course data optimized for the watching experience
 * All access control and progress calculations are performed server-side
 *
 * @param slug - Course slug
 * @param requestOptions - Additional request options like headers
 * @returns Course data with access control and progress information
 */
export const getCourseWatchingData = async (
  slug: string,
  requestOptions?: { headers?: Record<string, string> }
): Promise<ApiClientResponse<CourseWatchingResponse>> => {
  return await apiClient<CourseWatchingResponse>(
    `${COURSE_WATCHING_BASE_PATH}/${slug}`,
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
  return await apiClient<UpdateLessonProgressResponse>(
    `${COURSE_WATCHING_BASE_PATH}/lesson/${lessonId}/progress`,
    {
      method: 'PATCH',
      body: data as Record<string, unknown>,
    }
  );
};
