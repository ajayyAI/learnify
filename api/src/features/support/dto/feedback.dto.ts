import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

/**
 * Schema for feedback form submissions
 */
export const FeedbackSchema = z
  .object({
    name: z
      .string()
      .min(2, 'Name must be at least 2 characters')
      .max(100, 'Name must be at most 100 characters'),
    email: z
      .string()
      .email('Please enter a valid email address')
      .max(255, 'Email must be at most 255 characters'),
    message: z
      .string()
      .min(10, 'Message must be at least 10 characters')
      .max(2000, 'Message must be at most 2000 characters'),
  })
  .strict();

/**
 * DTO for feedback form submissions
 */
export class FeedbackDto extends createZodDto(FeedbackSchema) {}
