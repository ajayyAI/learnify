import { z } from 'zod';

const emailSchema = z.string().email('Invalid email address');
const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(
    /[!@#$%^&*()]/,
    'Password must contain at least one special character'
  );

export const authSchema = {
  login: z.object({
    email: emailSchema,
    password: z.string(),
  }),

  register: z
    .object({
      name: z.string().min(2, 'Name must be at least 2 characters'),
      email: emailSchema,
      password: passwordSchema,
      confirmPassword: z.string(),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: "Passwords don't match",
      path: ['confirmPassword'],
    }),

  reset: z.object({
    email: emailSchema,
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

export type ResetPasswordData = {
  token: string;
  newPassword: string;
};

export type AuthFormData = {
  login: LoginFormData;
  register: RegisterFormData;
  reset: ResetFormData;
  resetWithToken: ResetWithTokenFormData;
};
