import { CourseLevel } from '@learnify/types';
import { z } from 'zod';

const stripHtml = (html: string): string => {
  const div = document.createElement('div');
  div.innerHTML = html;
  return div.textContent || div.innerText || '';
};

export const CourseBaseSchema = z.object({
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

export const CourseInfoSchema = CourseBaseSchema.extend({
  description: z.string().refine((val) => stripHtml(val).length <= 4000, {
    message: 'Description cannot exceed 4000 characters',
  }),

  language: z.string().default('en').optional(),
});

export const CoursePricingBaseSchema = z.object({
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
});

const whitespaceRegex = /^\s+|\s+$/;
export const ItemValidation = z
  .string()
  .min(5, { message: 'Item must be at least 5 characters' })
  .max(100, { message: 'Item cannot exceed 100 characters' })
  .refine((val) => !val.match(whitespaceRegex), {
    message: 'Item cannot start or end with whitespace',
  });

export const CourseContentSchema = z.object({
  learningObjectives: z
    .array(ItemValidation)
    .max(20, { message: 'Maximum 20 learning objectives allowed' })
    .refine((items) => new Set(items).size === items.length, {
      message: 'Learning objectives must be unique',
    })
    .default([]),

  prerequisites: z
    .array(ItemValidation)
    .max(20, { message: 'Maximum 20 prerequisites allowed' })
    .refine((items) => new Set(items).size === items.length, {
      message: 'Prerequisites must be unique',
    })
    .default([]),
});

export const CourseEditSchema = CourseInfoSchema.merge(CoursePricingBaseSchema)
  .merge(CourseContentSchema)
  .refine(
    (data) => {
      if (data.price && data.salePrice) {
        return (
          Number.parseFloat(data.salePrice) < Number.parseFloat(data.price)
        );
      }
      return true;
    },
    {
      message: 'Sale price must be less than regular price',
      path: ['salePrice'],
    }
  );

export type CourseBaseValues = z.infer<typeof CourseBaseSchema>;
export type CourseInfoValues = z.infer<typeof CourseInfoSchema>;
export type CoursePricingValues = z.infer<typeof CoursePricingBaseSchema>;
export type CourseContentValues = z.infer<typeof CourseContentSchema>;
export type CourseEditFormValues = z.infer<typeof CourseEditSchema>;
