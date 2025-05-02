import { UserRole } from '@learnify/types';
import { z } from 'zod';

export const userFormSchema = z.object({
  name: z
    .string()
    .min(2, { message: 'Name must be at least 2 characters long' })
    .max(50, { message: 'Name must be at most 50 characters long' }),

  role: z.union(
    [
      z.enum([UserRole.INSTRUCTOR, UserRole.STUDENT, UserRole.SUPPORT]),
      z.literal('ADMIN'),
    ],
    {
      message: 'Please select a valid role',
    }
  ),

  isActive: z.boolean().default(true),

  emailVerified: z.boolean().default(false),

  bio: z
    .string()
    .max(5000, { message: 'Bio must be at most 5000 characters' })
    .optional()
    .nullable(),

  headline: z
    .string()
    .max(150, { message: 'Headline must be at most 150 characters long' })
    .optional()
    .nullable(),
});

export type UserFormValues = z.infer<typeof userFormSchema>;
