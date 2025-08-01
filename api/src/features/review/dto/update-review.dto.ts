import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

/**
 * Schema for updating a course review
 */
export const UpdateReviewSchema = z
  .object({
    ratingValue: z
      .number()
      .int()
      .min(1, { message: 'Rating must be at least 1' })
      .max(5, { message: 'Rating must be at most 5' })
      .optional()
      .describe('Rating value (1-5)'),
    reviewText: z
      .string()
      .trim()
      .max(2000, { message: 'Review text cannot exceed 2000 characters' })
      .optional()
      .describe('Review text content'),
  })
  .strict();

/**
 * DTO for updating a course review
 */
export class UpdateReviewDto extends createZodDto(UpdateReviewSchema) {}
