'use server';

import { CLIENT_CONSTANTS } from '@/lib/constants/client';
import { ApiError as HttpApiError } from '@/lib/http/errors';
import type { ApiResponse, User } from '@learnify/types';
import { ErrorCode } from '@learnify/types';
import { z } from 'zod';

const updateInstructorProfileSchema = z.object({
  userId: z.string().min(1),
  bio: z.string().min(50).max(500),
  expertise: z.array(z.string()).min(1),
  qualification: z.string().min(2),
  experience: z.number().min(0).max(50),
});

type UpdateInstructorProfileResponse = ApiResponse<{
  user: User;
}>;

export async function updateInstructorProfile(
  formData: z.infer<typeof updateInstructorProfileSchema>
): Promise<UpdateInstructorProfileResponse> {
  try {
    const data = updateInstructorProfileSchema.parse(formData);

    const response = await fetch(
      `${CLIENT_CONSTANTS.BACKEND_URL}/api/v1/users/${data.userId}/instructor-profile`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      }
    );

    const responseData =
      (await response.json()) as UpdateInstructorProfileResponse;
    return responseData;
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
        path: '/api/v1/users/instructor-profile',
        method: 'PUT',
        statusCode: 500,
        processingTime: 0,
      },
    };
  }
}
