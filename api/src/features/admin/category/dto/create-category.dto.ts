import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const AdminCreateCategorySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, { message: 'Name is required' })
      .max(50, { message: 'Name cannot exceed 50 characters' })
      .describe('Category name'),
    description: z
      .string()
      .trim()
      .max(300, { message: 'Description cannot exceed 300 characters' })
      .optional()
      .describe('Category description'),
  })
  .strict();

export class CreateCategoryDto extends createZodDto(
  AdminCreateCategorySchema,
) {}
