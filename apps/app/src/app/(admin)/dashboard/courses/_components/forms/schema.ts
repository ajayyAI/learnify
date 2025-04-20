import { CourseLevel } from '@learnify/types';
import { z } from 'zod';

export const CourseCreateSchema = z.object({
  title: z
    .string()
    .min(1, { message: 'Title is required' })
    .max(100, { message: 'Title cannot exceed 100 characters' }),

  categoryId: z.string().min(1, { message: 'Category is required' }),

  subtitle: z
    .string()
    .max(200, { message: 'Subtitle cannot exceed 200 characters' })
    .optional(),

  level: z.nativeEnum(CourseLevel).default(CourseLevel.ALL_LEVELS),
});

export type CourseCreateFormValues = z.infer<typeof CourseCreateSchema>;
