'use server';

import { ApiError as HttpApiError } from '@/lib/http/errors';
import { fetchClient } from '@/lib/http/fetch-client';
import type { ApiResponse, TUser } from '@learnify/types';
import { ErrorCode } from '@learnify/types';
import { z } from 'zod';

const updateInstructorProfileSchema = z.object({
  userId: z.string().min(1),
  fullName: z
    .string()
    .min(2, 'Full name must be at least 2 characters')
    .max(100, 'Full name must not exceed 100 characters')
    .regex(/^[a-zA-Z\s]*$/, 'Name can only contain letters and spaces'),
  headline: z
    .string()
    .min(10, 'Headline must be at least 10 characters')
    .max(100, 'Headline must not exceed 100 characters')
    .regex(/^[\w\s.,!?&-]*$/, 'Headline contains invalid characters'),
  biography: z
    .string()
    .min(100, 'Bio must be at least 100 characters')
    .max(1000, 'Bio must not exceed 1000 characters')
    .refine((val) => val.split(/\s+/).length >= 20, {
      message: 'Biography should contain at least 20 words',
    }),
  yearsOfExperience: z
    .number()
    .int('Years must be a whole number')
    .min(0, 'Experience cannot be negative')
    .max(50, 'Experience seems too high'),
  qualification: z
    .string()
    .min(2, 'Qualification must be at least 2 characters')
    .max(255, 'Qualification must not exceed 255 characters'),
});

export type UpdateInstructorProfileData = z.infer<
  typeof updateInstructorProfileSchema
>;

type UpdateInstructorProfileResponse = ApiResponse<
  TUser & Omit<UpdateInstructorProfileData, 'userId'>
>;

export async function updateInstructorProfile(
  formData: UpdateInstructorProfileData
): Promise<UpdateInstructorProfileResponse> {
  try {
    // Combine userId with form data and validate
    const data = updateInstructorProfileSchema.parse(formData);

    const response = await fetchClient(
      `/api/v1/users/${data.userId}/profile`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      }
    );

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
