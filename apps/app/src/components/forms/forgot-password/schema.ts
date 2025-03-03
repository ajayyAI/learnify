import { VALIDATORS } from '@/components/forms/shared';
import { z } from 'zod';

export const ForgotPasswordSchema = z.object({
  email: VALIDATORS.EMAIL,
});

export type ForgotPasswordFormType = z.infer<typeof ForgotPasswordSchema>;
