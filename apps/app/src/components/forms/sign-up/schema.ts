import { PASSWORD_REGEX } from '@/constants/regex';
import { z } from 'zod';

export const SignUpSchema = z.object({
  name: z
    .string()
    .min(3, { message: 'First name must be at least 3 characters' })
    .trim(),
  email: z
    .string()
    .email('Please enter a valid email address')
    .trim()
    .toLowerCase(),
  password: z
    .string()
    .min(8, { message: 'Password must be at least 8 characters' })
    .max(64, { message: 'Password cannot be longer than 64 characters' })
    .refine(
      (value) => PASSWORD_REGEX.test(value),
      'Password should contain only letters and numbers'
    ),
});

export type SignUpFormValues = z.infer<typeof SignUpSchema>;
