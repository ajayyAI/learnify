import { apiClient } from '@/lib/api/api-client';
import type { ApiClientResponse } from '@/lib/api/types';
import type { Course } from '@learnify/types';
import { COURSE_BASE_PATH } from './constants';

export type ReadonlyCourse = Readonly<Course>;

/**
 * Adds an instructor to a course
 * @param courseId - Course ID
 * @param instructorId - Instructor ID
 * @returns Success response
 */
export const addInstructorToCourse = async (
  courseId: string,
  instructorId: string
): Promise<ApiClientResponse<void>> => {
  return await apiClient<void>(
    `${COURSE_BASE_PATH}/${courseId}/instructors/${instructorId}`,
    {
      method: 'POST',
    }
  );
};

/**
 * Removes an instructor from a course
 * @param courseId - Course ID
 * @param instructorId - Instructor ID
 * @returns Success response
 */
export const removeInstructorFromCourse = async (
  courseId: string,
  instructorId: string
): Promise<ApiClientResponse<void>> => {
  return await apiClient<void>(
    `${COURSE_BASE_PATH}/${courseId}/instructors/${instructorId}`,
    {
      method: 'DELETE',
    }
  );
};

// ===== INVITE =====
/**
 * Invite instructors to a course
 * @param courseId - Course ID
 * @param dto - Invite payload
 * @returns Success response
 */
export const inviteInstructorsToCourse = async (
  courseId: string,
  dto: {
    userIds: string[];
    role: string;
    isFeatured?: boolean;
    canEdit?: boolean;
    canManageQA?: boolean;
  }
): Promise<ApiClientResponse<{ success: boolean }>> => {
  return await apiClient<{ success: boolean }>(
    `${COURSE_BASE_PATH}/${courseId}/instructors`,
    {
      method: 'POST',
      body: dto,
    }
  );
};

// ===== ACCEPT =====
/**
 * Accept an instructor invite
 */
export const acceptInstructorInvite = async (
  courseId: string,
  instructorId: string
): Promise<ApiClientResponse<void>> => {
  return await apiClient<void>(
    `${COURSE_BASE_PATH}/${courseId}/instructors/${instructorId}/accept`,
    { method: 'POST' }
  );
};

// ===== DECLINE =====
/**
 * Decline an instructor invite
 */
export const declineInstructorInvite = async (
  courseId: string,
  instructorId: string
): Promise<ApiClientResponse<{ count: number }>> => {
  return await apiClient<{ count: number }>(
    `${COURSE_BASE_PATH}/${courseId}/instructors/${instructorId}/decline`,
    { method: 'POST' }
  );
};

// ===== UPDATE =====
/**
 * Update instructor role and permissions
 */
export const updateInstructorInCourse = async (
  courseId: string,
  instructorId: string,
  dto: {
    role?: string;
    canEdit?: boolean;
    isFeatured?: boolean;
    canManageQA?: boolean;
  }
): Promise<ApiClientResponse<void>> => {
  return await apiClient<void>(
    `${COURSE_BASE_PATH}/${courseId}/instructors/${instructorId}`,
    { method: 'PATCH', body: dto }
  );
};
