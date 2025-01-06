'use server';

import { ApiError as HttpApiError } from '@/lib/http/errors';
import { fetchClient } from '@/lib/http/fetch-client';
import type { ApiResponse, TUser } from '@learnify/types';
import {
  type InstructorProfileFormData,
  instructorProfileSchema,
} from '../../(authenticated)/admin/courses/create/components/instructor/types';

type UpdateInstructorProfileResponse = ApiResponse<
  TUser & Omit<InstructorProfileFormData, 'userId'>
>;

export async function updateInstructorProfile(
  data: InstructorProfileFormData
): Promise<UpdateInstructorProfileResponse> {
  try {
    const validatedData = instructorProfileSchema.parse(data);

    const response = await fetchClient(
      `/api/v1/users/${validatedData.userId}/instructor-profile`,
      {
        method: 'PUT',
        body: JSON.stringify(validatedData),
      }
    );
    return response;
  } catch (error) {
    if (error instanceof HttpApiError && error.data) {
      return error.data as UpdateInstructorProfileResponse;
    }

    return {
      success: false,
      error: {
        code: 'NETWORK_ERROR',
        message: 'Failed to connect to the server. Please try again.',
      },
      meta: {
        timestamp: new Date().toISOString(),
        requestId: 'client-error',
        path: `/api/users/${data.userId}/instructor-profile`,
        method: 'PUT',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}
