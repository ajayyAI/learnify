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

const CreateCourseSchema = z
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
      .describe("Category ID"),

    instructorId: z
      .string()
      .trim()
      .min(1, "Instructor ID cannot be empty")
      .optional()
      .describe("Optional instructor ID (for admin use)"),

    level: courseLevelEnum
      .default(CourseLevel.BEGINNER)
      .describe("Course difficulty level"),

    price: z
      .number()
      .min(0, "Price cannot be negative")
      .max(1000000, "Price cannot exceed 1,000,000")
      .multipleOf(0.01, "Price must have at most 2 decimal places")
      .transform((val) => Number.parseFloat(val.toFixed(2))) // Ensure 2 decimal places
      .default(0)
      .describe("Course price"),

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
      .default([])
      .describe("List of learning outcomes"),

    requirements: z
      .array(
        z
          .string()
          .trim()
          .min(5, "Each requirement must be at least 5 characters")
          .max(200, "Each requirement cannot exceed 200 characters"),
      )
      .default([])
      .describe("List of course requirements"),

    language: z
      .string()
      .trim()
      .regex(
        /^[a-z]{2}(-[A-Z]{2})?$/,
        "Language must be in ISO format (e.g., 'en' or 'en-US')",
      )
      .max(35, "Language code cannot exceed 35 characters")
      .default("en")
      .describe("Course language"),

    estimatedDuration: z
      .number()
      .int()
      .positive("Duration must be a positive number")
      .safe("Duration must be within safe integer limits")
      .optional()
      .describe("Estimated course duration in minutes"),
  })
  .refine(
    (data) => {
      if (data.discountedPrice !== null && data.discountedPrice !== undefined) {
        return data.discountedPrice < data.price;
      }
      return true;
    },
    {
      message: "Discounted price must be less than regular price",
      path: ["discountedPrice"],
    },
  );

export class CreateCourseDto extends createZodDto(CreateCourseSchema) {}
