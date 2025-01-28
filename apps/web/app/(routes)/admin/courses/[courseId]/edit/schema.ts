import { CourseLevel } from '@learnify/types';
import { z } from 'zod';

// Cached regex patterns for better performance
const TITLE_PATTERN = /^[\w\s\-.,!?&()]+$/;
const LANGUAGE_PATTERN = /^[a-z]{2}(-[A-Z]{2})?$/;

export const formSchema = z
  .object({
    title: z
      .string()
      .min(10, 'Title must be at least 10 characters')
      .max(100, 'Title must not exceed 100 characters')
      .regex(TITLE_PATTERN, 'Title contains invalid characters'),
    subtitle: z
      .string()
      .max(200, 'Subtitle must not exceed 200 characters')
      .regex(TITLE_PATTERN, 'Subtitle contains invalid characters')
      .nullable(),
    description: z
      .string()
      .min(50, 'Description must be at least 50 characters')
      .max(5000, 'Description must not exceed 5000 characters')
      .transform((val) => val.replace(/\s+/g, ' '))
      .nullable(),
    categoryId: z.number().int().positive('Please select a category'),
    price: z
      .number()
      .nonnegative('Price must be non-negative')
      .max(9999999.99, 'Price cannot exceed 9,999,999.99')
      .transform((val) => Number(val.toFixed(2))),
    discountPrice: z
      .number()
      .nonnegative('Discount price must be non-negative')
      .max(9999999.99, 'Discount price cannot exceed 9,999,999.99')
      .transform((val) => Number(val.toFixed(2)))
      .nullable(),
    language: z
      .string()
      .min(2, 'Language code must be at least 2 characters')
      .max(35, 'Language code must not exceed 35 characters')
      .regex(LANGUAGE_PATTERN, 'Invalid language format')
      .default('en'),
    level: z.nativeEnum(CourseLevel).default(CourseLevel.ALL_LEVELS),
    learningGoals: z
      .array(
        z
          .string()
          .min(10, 'Each learning goal must be at least 10 characters')
          .max(200, 'Each learning goal must not exceed 200 characters')
          .transform((val) => val.replace(/\s+/g, ' '))
      )
      .min(2, 'At least 2 learning goals are required')
      .max(15, 'Maximum 15 learning goals allowed')
      .transform((arr) => [...new Set(arr)]),
    requirements: z
      .array(
        z
          .string()
          .min(5, 'Each requirement must be at least 5 characters')
          .max(200, 'Each requirement must not exceed 200 characters')
          .transform((val) => val.replace(/\s+/g, ' '))
      )
      .min(1, 'At least 1 requirement is required')
      .max(10, 'Maximum 10 requirements allowed')
      .transform((arr) => [...new Set(arr)]),
    thumbnailId: z
      .string()
      .regex(/^c[a-z0-9]{24}$/, 'Invalid asset ID format')
      .nullable(),
    previewVideoId: z
      .string()
      .regex(/^c[a-z0-9]{24}$/, 'Invalid asset ID format')
      .nullable(),
    instructors: z
      .array(
        z.object({
          instructorId: z.string(),
          bio: z
            .string()
            .min(50, 'Instructor bio must be at least 50 characters')
            .max(500, 'Instructor bio must not exceed 500 characters')
            .transform((val) => val.replace(/\s+/g, ' '))
            .nullable(),
          title: z
            .string()
            .min(3, 'Instructor title must be at least 3 characters')
            .max(100, 'Instructor title must not exceed 100 characters')
            .transform((val) => val.replace(/\s+/g, ' '))
            .nullable(),
          featured: z.boolean().default(false),
        })
      )
      .min(1, 'At least 1 instructor is required')
      .max(5, 'Maximum 5 instructors allowed')
      .optional(),
  })
  .strict();

export type EditCourseFormValues = z.infer<typeof formSchema>;
