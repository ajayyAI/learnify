import { CourseLevel } from '@prisma/client';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

const learningObjectiveSchema = z
  .string()
  .trim()
  .min(10, { message: 'Learning objective must be at least 10 characters' })
  .max(200, { message: 'Learning objective cannot exceed 200 characters' });

const prerequisiteSchema = z
  .string()
  .trim()
  .min(5, { message: 'Prerequisite must be at least 5 characters' })
  .max(150, { message: 'Prerequisite cannot exceed 150 characters' });

export const CourseInfoUpdateSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, { message: 'Title is required' })
      .max(100, { message: 'Title cannot exceed 100 characters' })
      .optional(),
    slug: z
      .string()
      .trim()
      .min(1, { message: 'Slug is required' })
      .regex(/^[a-z0-9-]+$/, {
        message:
          'Slug can only contain lowercase letters, numbers, and hyphens',
      })
      .optional(),
    subtitle: z
      .string()
      .trim()
      .min(1, { message: 'Subtitle is required' })
      .max(200, { message: 'Subtitle cannot exceed 200 characters' })
      .optional(),
    description: z
      .string()
      .trim()
      .min(100, { message: 'Description must be at least 100 characters' })
      .optional(),
    level: z.nativeEnum(CourseLevel).optional(),
    language: z
      .string()
      .min(1, { message: 'Please select a language' })
      .optional(),
    categoryId: z
      .string()
      .min(1, { message: 'Please select a category' })
      .optional(),
    learningObjectives: z
      .array(learningObjectiveSchema)
      .min(3, { message: 'At least 3 learning objectives are required' })
      .max(8, { message: 'Maximum 8 learning objectives are allowed' })
      .optional(),
    prerequisites: z
      .array(prerequisiteSchema)
      .max(6, { message: 'Maximum 6 prerequisites allowed' })
      .optional(),
    thumbnailId: z.string().optional().nullable(),
    promoVideoId: z.string().optional().nullable(),
  })
  .strict();

export class CourseInfoUpdateDto extends createZodDto(CourseInfoUpdateSchema) {}
