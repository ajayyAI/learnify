import { ContentType } from '@/types/course';
import { z } from 'zod';

export const CourseChapterSchema = z.object({
  title: z
    .string()
    .min(1, { message: 'Title is required' })
    .max(100, { message: 'Title cannot exceed 100 characters' }),
  description: z
    .string()
    .max(500, { message: 'Description cannot exceed 500 characters' })
    .optional(),
  displayOrder: z.coerce.number().int().min(0).optional(),
});

export const CourseLessonSchema = z.object({
  title: z
    .string()
    .min(1, { message: 'Title is required' })
    .max(100, { message: 'Title cannot exceed 100 characters' }),
  contentType: z.enum(
    [
      ContentType.DOCUMENT,
      ContentType.VIDEO,
      ContentType.QUIZ,
      ContentType.ASSIGNMENT,
    ],
    {
      errorMap: () => ({ message: 'Lesson type is required' }),
    }
  ),
  description: z
    .string()
    .max(500, { message: 'Description cannot exceed 500 characters' })
    .optional(),
  content: z.any().optional(),
  durationSeconds: z.coerce.number().int().min(0).optional(),
  displayOrder: z.coerce.number().int().min(0).optional(),
  isFreePreview: z.boolean().default(false),
});

export type CourseChapterFormValues = z.infer<typeof CourseChapterSchema>;
export type CourseLessonFormValues = z.infer<typeof CourseLessonSchema>;
