import { UserRole } from '@prisma/client';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// Minimum length requirements for bio - removed min length as requested
const BIO_MAX_LENGTH = 5000;

export const UpdateUserSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, { message: 'Name must be at least 2 characters' })
      .max(50, { message: 'Name must be at most 50 characters' })
      .optional(),

    role: z
      .nativeEnum(UserRole, {
        errorMap: () => ({
          message: 'Role must be one of the defined enum values',
        }),
      })
      .refine((role) => role !== UserRole.ADMIN, {
        message: 'Admin role cannot be assigned through this endpoint',
      })
      .optional(),

    isActive: z.boolean().optional(),

    emailVerified: z.boolean().optional(),

    bio: z
      .string()
      .max(BIO_MAX_LENGTH, {
        message: `Bio must be at most ${BIO_MAX_LENGTH} characters`,
      })
      .optional(),

    headline: z
      .string()
      .trim()
      .max(150, { message: 'Headline must be at most 150 characters' })
      .optional(),
  })
  .strict();

/**
 * DTO for updating a user by an admin, powered by Zod.
 */
export class UpdateUserDto extends createZodDto(UpdateUserSchema) {}
