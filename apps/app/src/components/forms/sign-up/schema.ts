import { VALIDATORS } from '@/components/forms/shared';
import { z } from 'zod';

export const SignUpSchema = z.object({
  name: VALIDATORS.NAME,
  email: VALIDATORS.EMAIL,
  password: VALIDATORS.PASSWORD,
});

export type SignUpFormValues = z.infer<typeof SignUpSchema>;
