import { z } from 'zod';

/**
 * Simplified metadata schema - only collecting essential information
 */
const MetadataSchema = z.object({
  url: z.string().optional(),
  timestamp: z.string().optional(),
});

/**
 * Schema for feedback form validation
 * Matches the backend's FeedbackSchema in feedback.dto.ts
 */
export const FeedbackFormSchema = z
  .object({
    name: z
      .string()
      .min(2, 'Name must be at least 2 characters')
      .max(100, 'Name must be at most 100 characters')
      .optional(),
    email: z
      .string()
      .email('Please enter a valid email address')
      .max(255, 'Email must be at most 255 characters'),
    message: z
      .string()
      .min(10, 'Message must be at least 10 characters')
      .max(2000, 'Message must be at most 2000 characters'),
    sentiment: z
      .string()
      .max(10, 'Sentiment must be at most 10 characters')
      .optional(),
    metadata: MetadataSchema.optional(),
  })
  .strict();

export type FeedbackFormValues = z.infer<typeof FeedbackFormSchema>;
