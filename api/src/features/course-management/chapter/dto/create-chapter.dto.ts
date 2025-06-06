import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const CreateChapterSchema = z
  .object({
    courseId: z
      .string()
      .trim()
      .min(1, { message: 'Course ID is required' })
      .describe('ID of the course this chapter belongs to'),
    title: z
      .string()
      .trim()
      .min(1, { message: 'Title is required' })
      .max(100, { message: 'Title cannot exceed 100 characters' })
      .describe('Chapter title'),
    description: z.string().trim().optional().describe('Chapter description'),
    displayOrder: z
      .number()
      .int()
      .min(0, { message: 'Display order must be a non-negative integer' })
      .optional()
      .describe(
        'Order of the chapter within the course (auto-assigned if not provided)',
      ),
  })
  .strict();

export class CreateChapterDto extends createZodDto(CreateChapterSchema) {}
