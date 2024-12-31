import { z } from 'zod';
import { CourseLevel } from '@learnify/types';

export const courseFormSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  level: z.nativeEnum(CourseLevel),
  categoryId: z.number().min(1, 'Category is required'),
  whatYouLearn: z.array(z.string()).min(1, 'Add at least one learning outcome'),
  requirements: z.array(z.string()).min(1, 'Add at least one requirement'),
  language: z.string().default('en'),
  estimatedDuration: z.number().min(1, 'Duration is required'),
  thumbnail: z.string().optional(),
  modules: z
    .array(
      z.object({
        id: z.number(),
        title: z.string(),
        description: z.string().optional(),
        courseId: z.string(),
        order: z.number(),
        chapters: z.array(
          z.object({
            id: z.number(),
            title: z.string(),
            description: z.string().optional(),
            isPreview: z.boolean(),
            moduleId: z.number(),
            order: z.number(),
          })
        ),
      })
    )
    .default([]),
  price: z.number().min(0, 'Price must be 0 or greater'),
  discountedPrice: z.number().optional(),
});

export type CourseFormValues = z.infer<typeof courseFormSchema>;

export const defaultValues: CourseFormValues = {
  title: '',
  description: '',
  level: CourseLevel.BEGINNER,
  categoryId: 1,
  whatYouLearn: [],
  requirements: [],
  language: 'en',
  estimatedDuration: 0,
  thumbnail: '',
  modules: [],
  price: 0,
  discountedPrice: undefined,
};

export interface Chapter {
  id: number;
  title: string;
  description?: string;
  isPreview: boolean;
  moduleId: number;
  order: number;
}

export interface Module {
  id: number;
  title: string;
  description?: string;
  courseId: string;
  order: number;
  chapters: Chapter[];
}
