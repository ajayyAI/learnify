import { z } from 'zod';

// Base validation schemas
const emailSchema = z
  .string()
  .email('Invalid email address')
  .min(1, 'Email is required');

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(
    /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/,
    'Password must contain at least one special character'
  );

const nameSchema = z
  .string()
  .min(2, 'Name must be at least 2 characters')
  .max(50, 'Name must be less than 50 characters')
  .regex(
    /^[a-zA-Z\s'-]+$/,
    'Name can only contain letters, spaces, hyphens, and apostrophes'
  );

// Login form
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});

export type LoginForm = z.infer<typeof loginSchema>;

// Registration form
export const registerSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

export type RegisterForm = z.infer<typeof registerSchema>;

// Password reset request form
export const resetSchema = z.object({
  email: emailSchema,
});

export type ResetForm = z.infer<typeof resetSchema>;

// Password reset with token form
export const resetWithTokenSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

export type ResetWithTokenForm = z.infer<typeof resetWithTokenSchema>;

// Form type discriminator
export const FORM_TYPES = {
  LOGIN: 'login',
  REGISTER: 'register',
  RESET: 'reset',
  RESET_WITH_TOKEN: 'resetWithToken',
} as const;

export type FormType = (typeof FORM_TYPES)[keyof typeof FORM_TYPES];

// Combined schema map for form validation
export const formSchemas = {
  [FORM_TYPES.LOGIN]: loginSchema,
  [FORM_TYPES.REGISTER]: registerSchema,
  [FORM_TYPES.RESET]: resetSchema,
  [FORM_TYPES.RESET_WITH_TOKEN]: resetWithTokenSchema,
} as const;

// Type helper to get form data type based on form type
export type FormData<T extends FormType> = T extends typeof FORM_TYPES.LOGIN
  ? LoginForm
  : T extends typeof FORM_TYPES.REGISTER
    ? RegisterForm
    : T extends typeof FORM_TYPES.RESET
      ? ResetForm
      : T extends typeof FORM_TYPES.RESET_WITH_TOKEN
        ? ResetWithTokenForm
        : never;

// Default values for each form type
export const defaultFormValues: { [K in FormType]: FormData<K> } = {
  [FORM_TYPES.LOGIN]: {
    email: '',
    password: '',
  },
  [FORM_TYPES.REGISTER]: {
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  },
  [FORM_TYPES.RESET]: {
    email: '',
  },
  [FORM_TYPES.RESET_WITH_TOKEN]: {
    password: '',
    confirmPassword: '',
  },
} as const;

// Type for reset password token data
export type ResetPasswordData = Readonly<{
  token: string;
  newPassword: string;
}>;
