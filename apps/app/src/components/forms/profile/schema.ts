import { z } from 'zod';

// Validation constants for consistent validation
const NAME_REGEX = /^[a-zA-Z\s-']+$/;

// Minimum length requirements
const BIO_MIN_LENGTH = 50;

export const ProfileEditSchema = z.object({
  name: z
    .string()
    .min(2, { message: 'Name must be at least 2 characters' })
    .max(50, { message: 'Name cannot be longer than 50 characters' })
    .trim()
    .refine((value) => NAME_REGEX.test(value), {
      message:
        'Name should only contain letters, spaces, hyphens, and apostrophes',
    }),
  headline: z
    .string()
    .max(150, { message: 'Headline cannot be longer than 150 characters' })
    .optional()
    .nullable()
    .transform((val) => (val === '' ? null : val?.trim())),
  bio: z
    .string()
    .min(BIO_MIN_LENGTH, {
      message: `Bio must be at least ${BIO_MIN_LENGTH} characters`,
    })
    .max(5000, { message: 'Bio cannot be longer than 5000 characters' })
    .optional()
    .nullable()
    .transform((val) => (val === '' ? null : val)),
});

export type ProfileEditFormValues = z.infer<typeof ProfileEditSchema>;
