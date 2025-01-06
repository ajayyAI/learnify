'use server';

import { ApiError as HttpApiError } from '@/lib/http/errors';
import { fetchClient } from '@/lib/http/fetch-client';
import type { ApiResponse, TUser } from '@learnify/types';
import { ErrorCode } from '@learnify/types';
import {
  type UpdateInstructorProfileData,
  updateInstructorProfileSchema,
} from '../../(authenticated)/admin/courses/create/components/instructor/schemas';

type UpdateInstructorProfileResponse = ApiResponse<
  TUser & Omit<UpdateInstructorProfileData, 'userId'>
>;

export async function updateInstructorProfile(
  formData: UpdateInstructorProfileData
): Promise<UpdateInstructorProfileResponse> {
  try {
    // Validate the data
    const data = updateInstructorProfileSchema.parse(formData);

    const response = await fetchClient(`/api/v1/users/${data.userId}/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    return response as UpdateInstructorProfileResponse;
  } catch (error) {
    if (error instanceof HttpApiError && error.data) {
      return error.data as UpdateInstructorProfileResponse;
    }

    return {
      success: false,
      error: {
        code: ErrorCode.NETWORK_ERROR,
        message: 'Failed to connect to the server. Please try again.',
      },
      meta: {
        timestamp: new Date().toISOString(),
        requestId: 'client-error',
        path: `/api/v1/users/${formData.userId}/profile`,
        method: 'PUT',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}
