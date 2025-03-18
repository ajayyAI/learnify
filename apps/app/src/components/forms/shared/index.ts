import { z } from 'zod';

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,64}$/;
const NAME_REGEX = /^[a-zA-Z\s-']+$/;
const VALID_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/jpg'];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB

export const VALIDATORS = {
  PASSWORD: z
    .string()
    .min(8, { message: 'Password must be at least 8 characters' })
    .max(64, { message: 'Password cannot be longer than 64 characters' })
    .refine(
      (value) => PASSWORD_REGEX.test(value),
      'Password must include at least one uppercase letter, one lowercase letter, and one number'
    ),

  EMAIL: z
    .string()
    .email('Please enter a valid email address')
    .max(254, { message: 'Email cannot be longer than 254 characters' })
    .trim()
    .toLowerCase(),

  NAME: z
    .string()
    .min(2, { message: 'Name must be at least 2 characters' })
    .max(50, { message: 'Name cannot be longer than 50 characters' })
    .trim()
    .refine(
      (value) => NAME_REGEX.test(value),
      'Name should only contain letters, spaces, hyphens, and apostrophes'
    ),

  TEXT_FIELD: (fieldName: string, { minLength = 0, maxLength = 500 }) =>
    z
      .string()
      .min(minLength, {
        message: `${fieldName} must be at least ${minLength} characters`,
      })
      .max(maxLength, {
        message: `${fieldName} cannot be longer than ${maxLength} characters`,
      })
      .optional()
      .transform((val) => (val === '' ? undefined : val)),

  IMAGE: z
    .any()
    .optional()
    .refine(
      (file: FileList | undefined) => {
        if (!file || file.length === 0) return true;
        return VALID_IMAGE_TYPES.includes(file[0].type);
      },
      { message: 'Only JPEG or PNG images are accepted' }
    )
    .refine(
      (file: FileList | undefined) => {
        if (!file || file.length === 0) return true;
        return file[0].size <= MAX_IMAGE_SIZE;
      },
      { message: 'Image must be smaller than 5MB' }
    ),
};
