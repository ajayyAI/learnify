import { z } from 'zod';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
    'Password must contain at least one uppercase letter, one lowercase letter, one number and one special character'
  );

export const authSchema = {
  login: z.object({
    email: z.string().email('Please enter a valid email address'),
    password: passwordSchema,
  }),

  register: z
    .object({
      name: z.string().min(2, 'Name must be at least 2 characters'),
      email: z.string().email('Please enter a valid email address'),
      password: passwordSchema,
      confirmPassword: z.string(),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: "Passwords don't match",
      path: ['confirmPassword'],
    }),

  reset: z.object({
    email: z.string().email('Please enter a valid email address'),
  }),

  resetWithToken: z
    .object({
      password: passwordSchema,
      confirmPassword: z.string(),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: "Passwords don't match",
      path: ['confirmPassword'],
    }),
};

export type AuthSchema = typeof authSchema;

export type LoginFormData = z.infer<typeof authSchema.login>;
export type RegisterFormData = z.infer<typeof authSchema.register>;
export type ResetFormData = z.infer<typeof authSchema.reset>;
export type ResetWithTokenFormData = z.infer<typeof authSchema.resetWithToken>;

export type AuthFormData = {
  login: LoginFormData;
  register: RegisterFormData;
  reset: ResetFormData;
  resetWithToken: ResetWithTokenFormData;
};
