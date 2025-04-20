import { VALIDATORS } from '@/components/forms/shared';
import { z } from 'zod';

export const CategorySchema = z.object({
  name: VALIDATORS.NAME,
  description: VALIDATORS.TEXT_FIELD('Description', { maxLength: 500 }),
});

export type CategoryFormValues = z.infer<typeof CategorySchema>;
