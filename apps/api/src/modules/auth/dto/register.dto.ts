import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const NO_WHITESPACE_REGEX = /\s/;
const NO_REPEATED_CHARS_REGEX = /(.)\1{2,}/;

export const passwordSchema = z
  .string()
  .min(6, "Password must be at least 6 characters")
  .max(100, "Password is too long")
  .regex(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
    "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character",
  )
  .refine(
    (value) => !NO_WHITESPACE_REGEX.test(value),
    "Password cannot contain whitespace",
  )
  .refine(
    (value) => !NO_REPEATED_CHARS_REGEX.test(value),
    "Password cannot contain repeated characters more than twice in a row",
  );

const RegisterSchema = z.object({
  email: z
    .string()
    .email("Invalid email format")
    .min(3, "Email is too short")
    .max(255, "Email is too long")
    .transform((val) => val.toLowerCase())
    .describe("User's email address"),
  password: passwordSchema.describe("User's password"),
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name is too long")
    .regex(
      /^[a-zA-Z\s'-]+$/,
      "Name can only contain letters, spaces, hyphens, and apostrophes",
    )
    .transform((val) => val.trim())
    .describe("User's full name"),
});

export class RegisterDto extends createZodDto(RegisterSchema) {}
