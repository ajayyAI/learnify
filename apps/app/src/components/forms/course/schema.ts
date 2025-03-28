import { CourseLevel } from '@learnify/types';
import { z } from 'zod';

const stripHtml = (html: string) => {
  const div = document.createElement('div');
  div.innerHTML = html;
  return div.textContent || div.innerText || '';
};

export const CourseSchema = z.object({
  title: z
    .string()
    .min(1, { message: 'Title is required' })
    .max(100, { message: 'Title cannot exceed 100 characters' }),

  categoryId: z.string().min(1, { message: 'Category is required' }),

  subtitle: z
    .string()
    .max(200, { message: 'Subtitle cannot exceed 200 characters' })
    .optional(),

  description: z
    .string()
    .transform((val) => stripHtml(val))
    .refine((val) => val.length <= 500, {
      message: 'Description cannot exceed 500 characters',
    }),

  level: z.nativeEnum(CourseLevel).default(CourseLevel.ALL_LEVELS),

  language: z.string().default('en').optional(),

  price: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, {
      message: 'Price must be a valid decimal (e.g., 29.99)',
    })
    .optional(),

  salePrice: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, {
      message: 'Sale price must be a valid decimal (e.g., 19.99)',
    })
    .optional(),

  salePriceEndDate: z.coerce.date().optional().nullable(),

  learningObjectives: z.array(z.string()).default([]).optional(),

  prerequisites: z.array(z.string()).default([]).optional(),
});

export type CourseFormValues = z.infer<typeof CourseSchema>;
