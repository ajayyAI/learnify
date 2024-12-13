import { CourseLevel } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";

// Create a type-safe enum parsing
const courseLevelEnum = z.nativeEnum(CourseLevel, {
  errorMap: (_issue, _ctx) => ({
    message:
      "Invalid course level. Must be one of: BEGINNER, INTERMEDIATE, ADVANCED",
  }),
});

const UpdateCourseSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Title must be at least 3 characters long")
      .max(100, "Title cannot exceed 100 characters")
      .regex(
        /^[\w\s\-'.]+$/i,
        "Title can only contain letters, numbers, spaces, and basic punctuation",
      )
      .optional()
      .describe("Course title"),

    description: z
      .string()
      .trim()
      .min(20, "Description must be at least 20 characters long")
      .max(5000, "Description cannot exceed 5000 characters")
      .optional()
      .describe("Course description"),

    categoryId: z
      .number()
      .int()
      .positive("Category ID must be a positive number")
      .safe("Category ID must be within safe integer limits")
      .optional()
      .describe("Category ID"),

    level: courseLevelEnum.optional().describe("Course difficulty level"),

    price: z
      .number()
      .min(0, "Price cannot be negative")
      .max(1000000, "Price cannot exceed 1,000,000")
      .multipleOf(0.01, "Price must have at most 2 decimal places")
      .transform((val) => Number.parseFloat(val.toFixed(2))) // Ensure 2 decimal places
      .optional(),

    thumbnailAssetId: z
      .string()
      .trim()
      .min(1, "Thumbnail asset ID is required when provided")
      .optional()
      .nullable()
      .describe("ID of the thumbnail asset"),

    previewVideoAssetId: z
      .string()
      .trim()
      .min(1, "Preview video asset ID is required when provided")
      .optional()
      .nullable()
      .describe("ID of the preview video asset"),

    discountedPrice: z
      .number()
      .min(0, "Discounted price cannot be negative")
      .max(1000000, "Discounted price cannot exceed 1,000,000")
      .multipleOf(0.01, "Discounted price must have at most 2 decimal places")
      .transform((val) => Number.parseFloat(val.toFixed(2))) // Ensure 2 decimal places
      .nullable()
      .optional()
      .describe("Optional discounted price"),

    whatYouLearn: z
      .array(
        z
          .string()
          .trim()
          .min(5, "Each learning outcome must be at least 5 characters")
          .max(200, "Each learning outcome cannot exceed 200 characters"),
      )
      .min(3, "At least three learning outcomes are required")
      .max(15, "Cannot exceed 15 learning outcomes")
      .optional()
      .describe("List of learning outcomes"),

    requirements: z
      .array(
        z
          .string()
          .trim()
          .min(5, "Each requirement must be at least 5 characters")
          .max(200, "Each requirement cannot exceed 200 characters"),
      )
      .min(1, "At least one requirement is required")
      .max(10, "Cannot exceed 10 requirements")
      .optional()
      .describe("List of course requirements"),

    language: z
      .string()
      .trim()
      .regex(
        /^[a-z]{2}(-[A-Z]{2})?$/,
        "Language must be in ISO format (e.g., 'en' or 'en-US')",
      )
      .max(35, "Language code cannot exceed 35 characters")
      .optional()
      .describe("Course language"),

    estimatedDuration: z
      .number()
      .int()
      .min(5, "Duration must be at least 5 minutes")
      .max(18000, "Duration cannot exceed 300 hours (18,000 minutes)")
      .optional()
      .describe("Estimated course duration in minutes"),
  })
  .strict()
  .superRefine((data, ctx) => {
    // Price validations
    if (
      data.price !== undefined &&
      data.discountedPrice !== undefined &&
      data.discountedPrice !== null
    ) {
      if (data.discountedPrice >= data.price) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Discounted price must be less than the regular price",
          path: ["discountedPrice"],
        });
      }

      // Ensure minimum discount percentage (e.g., at least 5% discount)
      const discountPercentage =
        ((data.price - data.discountedPrice) / data.price) * 100;
      if (discountPercentage < 5) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Discount must be at least 5% of the regular price",
          path: ["discountedPrice"],
        });
      }
    }

    // Validate estimated duration is reasonable
    if (data.estimatedDuration) {
      const maxDurationHours = 300; // Maximum 300 hours
      const durationHours = data.estimatedDuration / 60;
      if (durationHours > maxDurationHours) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Course duration cannot exceed ${maxDurationHours} hours`,
          path: ["estimatedDuration"],
        });
      }
    }
  });

export class UpdateCourseDto extends createZodDto(UpdateCourseSchema) {}
