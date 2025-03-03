import { VALIDATORS } from '@/components/forms/shared';
import { z } from 'zod';

export const MagicLinkSchema = z.object({
  email: VALIDATORS.EMAIL,
});

export type MagicLinkFormType = z.infer<typeof MagicLinkSchema>;
