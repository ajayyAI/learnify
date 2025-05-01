import { createZodDto } from "nestjs-zod";
import { z } from "zod";

// Validation constants for consistent validation
const NAME_REGEX = /^[a-zA-Z\s-']+$/;

// Minimum length requirements
const BIO_MIN_LENGTH = 50;

export const UpdateProfileSchema = z
  .object({
    name: z
      .string()
      .min(2, { message: "Name must be at least 2 characters" })
      .max(50, { message: "Name must be at most 50 characters" })
      .refine((value) => NAME_REGEX.test(value), {
        message:
          "Name should only contain letters, spaces, hyphens, and apostrophes",
      })
      .optional(),
    headline: z
      .string()
      .max(150, { message: "Headline must be at most 150 characters" })
      .optional()
      .nullable(),
    bio: z
      .string()
      .min(BIO_MIN_LENGTH, {
        message: `Bio must be at least ${BIO_MIN_LENGTH} characters`,
      })
      .max(5000, { message: "Bio must be at most 5000 characters" })
      .optional()
      .nullable(),
    website: z
      .string()
      .url({ message: "Website must be a valid URL" })
      .max(255, { message: "Website must be at most 255 characters" })
      .optional()
      .nullable(),
    socialLinks: z
      .record(z.string().url({ message: "Social link must be a valid URL" }))
      .optional()
      .nullable(),
    avatarId: z.string().optional().nullable(),
  })
  .strict();

/**
 * DTO for updating a user profile
 */
export class UpdateProfileDto extends createZodDto(UpdateProfileSchema) {}
