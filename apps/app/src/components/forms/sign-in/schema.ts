import { VALIDATORS } from '@/components/forms/shared';
import { z } from 'zod';

export const SignInSchema = z.object({
  email: VALIDATORS.EMAIL,
  password: VALIDATORS.PASSWORD,
});

export type SignInFormValues = z.infer<typeof SignInSchema>;
