import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// -------------------- BATCH UPDATE DTO --------------------

export const LessonDocumentContentBatchSchema = z.object({
  lessons: z
    .array(
      z.object({
        lessonId: z.string().min(1),
        body: z.string().min(1),
        format: z.enum(['html']).optional(),
        wordCount: z.number().optional(),
        estimatedReadTime: z.number().optional(),
      }),
    )
    .min(1, 'At least one lesson must be provided'),
});

export class LessonDocumentContentBatchUpdateDto extends createZodDto(
  LessonDocumentContentBatchSchema,
) {}
