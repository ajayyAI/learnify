import { VALIDATORS } from '@/components/forms/shared';
import { z } from 'zod';

export const ProfileEditSchema = z.object({
  name: VALIDATORS.NAME,
  headline: VALIDATORS.TEXT_FIELD('Headline', 100),
  bio: VALIDATORS.TEXT_FIELD('Bio', 2000),
  image: VALIDATORS.IMAGE,
});

export type ProfileEditFormValues = z.infer<typeof ProfileEditSchema>;
