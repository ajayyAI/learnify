import { z } from 'zod';

export const MagicLinkSchema = z.object({
  email: z
    .string()
    .email('Please enter a valid email address')
    .trim()
    .toLowerCase(),
});

export type MagicLinkFormType = z.infer<typeof MagicLinkSchema>;
