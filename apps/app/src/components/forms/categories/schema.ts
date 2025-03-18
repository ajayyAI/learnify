import { VALIDATORS } from '@/components/forms/shared';
import { z } from 'zod';

export const CategorySchema = z.object({
  name: VALIDATORS.NAME,
  slug: z
    .string()
    .min(3, { message: 'Slug must be at least 3 characters long' })
    .max(50, { message: 'Slug must be at most 50 characters long' })
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
      message:
        'Slug can only contain lowercase letters, numbers, and hyphens, and cannot start or end with a hyphen',
    }),
  description: VALIDATORS.TEXT_FIELD('Description', { maxLength: 500 }),
  parentId: z.string().optional().nullable(),
});

export type CategoryFormValues = z.infer<typeof CategorySchema>;
