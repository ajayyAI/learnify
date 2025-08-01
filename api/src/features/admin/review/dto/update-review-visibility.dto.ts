import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

/**
 * Schema for updating review visibility
 */
export const UpdateReviewVisibilitySchema = z
  .object({
    isVisible: z
      .boolean()
      .describe('Whether the review should be visible to users'),
  })
  .strict();

/**
 * DTO for updating review visibility
 */
export class UpdateReviewVisibilityDto extends createZodDto(
  UpdateReviewVisibilitySchema,
) {}
