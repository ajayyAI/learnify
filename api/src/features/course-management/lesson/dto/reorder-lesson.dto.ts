import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

/**
 * DTO for reordering a lesson by specifying its new position
 */
export const ReorderLessonSchema = z
  .object({
    lessonId: z
      .string()
      .trim()
      .min(1, { message: 'Lesson ID is required' })
      .describe('ID of the lesson to reorder'),
    chapterId: z
      .string()
      .trim()
      .min(1, { message: 'Chapter ID is required' })
      .describe('ID of the chapter this lesson belongs to'),
    newDisplayOrder: z
      .number()
      .int()
      .min(0, { message: 'Display order must be a non-negative integer' })
      .describe('New display order for the lesson'),
  })
  .strict();

export class ReorderLessonDto extends createZodDto(ReorderLessonSchema) {}
