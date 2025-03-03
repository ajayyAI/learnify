import { VALIDATORS } from '@/components/forms/shared';
import { z } from 'zod';

export const ResetPasswordSchema = z
  .object({
    password: VALIDATORS.PASSWORD,
    confirmPassword: z.string(),
    currentPassword: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  .refine(
    (data) => !data.currentPassword || data.password !== data.currentPassword,
    {
      message: 'New password must be different from current password',
      path: ['password'],
    }
  );

export type ResetPasswordFormType = z.infer<typeof ResetPasswordSchema>;
