import { CourseLevel } from '@learnify/types';
import { z } from 'zod';

export const EditCourseFormSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100),
  subtitle: z.string().max(150).optional().nullable(),
  description: z.string().optional().nullable(),
  categoryId: z.number().min(1, 'Category is required'),
  price: z.coerce.number().min(0),
  discountPrice: z.coerce.number().optional().nullable(),
  level: z.nativeEnum(CourseLevel),
  learningGoals: z.array(z.string().min(1)).max(15),
  requirements: z.array(z.string().min(1)).max(10),
  thumbnailId: z.string().optional().nullable(),
  previewVideoId: z.string().optional().nullable(),
});

export type EditCourseFormValues = z.infer<typeof EditCourseFormSchema>;
