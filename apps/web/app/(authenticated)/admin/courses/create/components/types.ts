import { CourseLevel } from '@learnify/types';
import { z } from 'zod';

export const moduleSchema = z.object({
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
});

export interface CourseMedia {
  previewVideoId?: string;
  thumbnailId?: string;
}

export interface UploadProgress {
  progress: number;
  status: 'idle' | 'uploading' | 'completed' | 'error';
  error?: string;
}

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

export const defaultValues: CourseFormValues = {
  title: '',
  description: '',
  level: CourseLevel.BEGINNER,
  language: 'en',
  categoryId: '',
  estimatedDuration: 1,
  requirements: [],
  whatYouLearn: [],
  modules: [],
  instructorId: '',
  previewVideoId: undefined,
  thumbnailId: undefined,
  discountedPrice: undefined,
  price: 1499,
  courseId: undefined,
};

export const courseFormSchema = z
  .object({
    title: z.string().min(1, 'Title is required'),
    description: z
      .string()
      .min(10, 'Description must be at least 10 characters long')
      .max(5000, 'Description must not exceed 5000 characters'),
    level: z.nativeEnum(CourseLevel),
    categoryId: z.string().min(1, 'Category is required'),
    language: z.string().min(1, 'Language is required'),
    estimatedDuration: z.number().min(1, 'Duration is required').optional(),
    requirements: z.array(z.string()).min(1, 'Add at least one requirement'),
    whatYouLearn: z
      .array(z.string())
      .min(1, 'Add at least one learning outcome'),
    modules: z.array(moduleSchema),
    instructorId: z.string().min(1, 'Instructor is required'),
    previewVideoId: z.string().optional(),
    thumbnailId: z.string().optional(),
    price: z
      .number()
      .min(0, 'Price must be greater than or equal to 0')
      .nonnegative('Price cannot be negative'),
    discountedPrice: z.union([
      z
        .number()
        .min(0, 'Discount price must be greater than or equal to 0')
        .nonnegative('Discount price cannot be negative'),
      z.undefined(),
    ]),
    courseId: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.discountedPrice === undefined) return true;
      return data.discountedPrice < data.price;
    },
    {
      message: 'Discount price must be lower than the regular price',
      path: ['discountedPrice'],
    }
  );

export interface CourseFormValues extends z.infer<typeof courseFormSchema> {}
