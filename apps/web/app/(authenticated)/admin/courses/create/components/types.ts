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

export interface CourseFormValues {
  title: string;
  description: string;
  level: string;
  language: string;
  categoryId: string;
  estimatedDuration: number;
  requirements: string[];
  whatYouLearn: string[];
  instructorId: string;
  modules: Module[];
  previewVideoId?: string;
  thumbnailId?: string;
}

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
};

export const courseFormSchema = z.object({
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
  whatYouLearn: z.array(z.string()).min(1, 'Add at least one learning outcome'),
  modules: z.array(moduleSchema),
  instructorId: z.string().min(1, 'Instructor is required'),
  previewVideoId: z.string().optional(),
  thumbnailId: z.string().optional(),
});
