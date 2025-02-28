import { PASSWORD_REGEX } from '@/constants/regex';
import { z } from 'zod';

export const SignInSchema = z.object({
  email: z.string().email('You must give a valid email'),
  password: z
    .string()
    .min(8, { message: 'Your password must be atleast 8 characters long' })
    .max(64, {
      message: 'Your password can not be longer then 64 characters long',
    })
    .refine(
      (value) => PASSWORD_REGEX.test(value ?? ''),
      'password should contain only alphabets and numbers'
    ),
});
