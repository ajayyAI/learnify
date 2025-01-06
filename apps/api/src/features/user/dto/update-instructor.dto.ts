import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const WORD_SPLIT_REGEX = /\s+/;

const UpdateInstructorProfileSchema = z.object({
  userId: z.string().min(1).describe("The ID of the user to update"),
  fullName: z
    .string()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name must not exceed 100 characters")
    .regex(/^[a-zA-Z\s]*$/, "Name can only contain letters and spaces"),
  headline: z
    .string()
    .min(10, "Headline must be at least 10 characters")
    .max(100, "Headline must not exceed 100 characters")
    .regex(/^[\w\s.,!?&-]*$/, "Headline contains invalid characters"),
  biography: z
    .string()
    .min(100, "Bio must be at least 100 characters")
    .max(1000, "Bio must not exceed 1000 characters")
    .refine((val) => val.split(WORD_SPLIT_REGEX).length >= 20, {
      message: "Biography should contain at least 20 words",
    }),
  yearsOfExperience: z
    .number()
    .int("Years must be a whole number")
    .min(0, "Experience cannot be negative")
    .max(50, "Experience seems too high"),
  qualification: z
    .string()
    .min(2, "Qualification must be at least 2 characters")
    .max(255, "Qualification must not exceed 255 characters"),
});

export class UpdateInstructorProfileDto extends createZodDto(
  UpdateInstructorProfileSchema,
) {
  fullName: string;
  headline?: string;
  biography?: string;
  yearsOfExperience?: number;
  qualification?: string;
}
