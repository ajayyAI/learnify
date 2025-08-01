import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

/**
 * Schema for creating a course review
 */
export const CreateReviewSchema = z
  .object({
    courseId: z
      .string()
      .trim()
      .min(1, { message: 'Course ID is required' })
      .describe('Course ID to review'),
    ratingValue: z
      .number()
      .int()
      .min(1, { message: 'Rating must be at least 1' })
      .max(5, { message: 'Rating must be at most 5' })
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
 * DTO for creating a course review
 */
export class CreateReviewDto extends createZodDto(CreateReviewSchema) {}
