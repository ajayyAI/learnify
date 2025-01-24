import { CourseLevel } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";
import { COURSE_VALIDATION_RULES } from "../types/course.types";

// Cached regex patterns for better performance
const TITLE_PATTERN = /^[\w\s\-.,!?&()]+$/;

// Memoized base schemas for reuse
const titleSchema = z.lazy(() =>
  z
    .string()
    .trim()
    .min(
      COURSE_VALIDATION_RULES.MIN_TITLE_LENGTH,
      `Title must be at least ${COURSE_VALIDATION_RULES.MIN_TITLE_LENGTH} characters long`,
    )
    .max(
      COURSE_VALIDATION_RULES.MAX_TITLE_LENGTH,
      `Title must not exceed ${COURSE_VALIDATION_RULES.MAX_TITLE_LENGTH} characters`,
    )
    .regex(TITLE_PATTERN, "Title contains invalid characters")
    .describe("Course title"),
);

const subtitleSchema = z.lazy(() =>
  z
    .string()
    .trim()
    .max(
      COURSE_VALIDATION_RULES.MAX_SUBTITLE_LENGTH,
      `Subtitle must not exceed ${COURSE_VALIDATION_RULES.MAX_SUBTITLE_LENGTH} characters`,
    )
    .regex(TITLE_PATTERN, "Subtitle contains invalid characters")
    .nullable()
    .describe("Course subtitle"),
);

const descriptionSchema = z.lazy(() =>
  z
    .string()
    .trim()
    .min(
      COURSE_VALIDATION_RULES.MIN_DESCRIPTION_LENGTH,
      `Description must be at least ${COURSE_VALIDATION_RULES.MIN_DESCRIPTION_LENGTH} characters long`,
    )
    .max(
      COURSE_VALIDATION_RULES.MAX_DESCRIPTION_LENGTH,
      `Description must not exceed ${COURSE_VALIDATION_RULES.MAX_DESCRIPTION_LENGTH} characters`,
    )
    .transform((val) => val.replace(/\s+/g, " "))
    .nullable()
    .describe("Course description"),
);

const priceSchema = z.lazy(() =>
  z
    .number()
    .nonnegative("Price must be non-negative")
    .max(
      COURSE_VALIDATION_RULES.MAX_PRICE,
      `Price cannot exceed ${COURSE_VALIDATION_RULES.MAX_PRICE}`,
    )
    .transform((val) =>
      Number(val.toFixed(COURSE_VALIDATION_RULES.DECIMAL_PLACES)),
    )
    .describe("Course price"),
);

const discountPriceSchema = z.lazy(() =>
  z
    .number()
    .nonnegative("Discount price must be non-negative")
    .max(
      COURSE_VALIDATION_RULES.MAX_PRICE,
      `Discount price cannot exceed ${COURSE_VALIDATION_RULES.MAX_PRICE}`,
    )
    .transform((val) =>
      Number(val.toFixed(COURSE_VALIDATION_RULES.DECIMAL_PLACES)),
    )
    .nullable()
    .describe("Course discount price"),
);

const learningGoalsSchema = z.lazy(() =>
  z
    .array(
      z
        .string()
        .trim()
        .min(COURSE_VALIDATION_RULES.MIN_LEARNING_GOAL_LENGTH)
        .max(COURSE_VALIDATION_RULES.MAX_LEARNING_GOAL_LENGTH)
        .transform((val) => val.replace(/\s+/g, " ")),
    )
    .min(
      COURSE_VALIDATION_RULES.MIN_LEARNING_GOALS,
      `At least ${COURSE_VALIDATION_RULES.MIN_LEARNING_GOALS} learning goals are required`,
    )
    .max(
      COURSE_VALIDATION_RULES.MAX_LEARNING_GOALS,
      `Maximum ${COURSE_VALIDATION_RULES.MAX_LEARNING_GOALS} learning goals allowed`,
    )
    .transform((arr) => [...new Set(arr)])
    .describe("Course learning goals"),
);

const requirementsSchema = z.lazy(() =>
  z
    .array(
      z
        .string()
        .trim()
        .min(COURSE_VALIDATION_RULES.MIN_REQUIREMENT_LENGTH)
        .max(COURSE_VALIDATION_RULES.MAX_REQUIREMENT_LENGTH)
        .transform((val) => val.replace(/\s+/g, " ")),
    )
    .min(
      COURSE_VALIDATION_RULES.MIN_REQUIREMENTS,
      `At least ${COURSE_VALIDATION_RULES.MIN_REQUIREMENTS} requirement is required`,
    )
    .max(
      COURSE_VALIDATION_RULES.MAX_REQUIREMENTS,
      `Maximum ${COURSE_VALIDATION_RULES.MAX_REQUIREMENTS} requirements allowed`,
    )
    .transform((arr) => [...new Set(arr)])
    .describe("Course requirements"),
);

const instructorSchema = z.lazy(() =>
  z.object({
    instructorId: z.string(),
    bio: z
      .string()
      .trim()
      .min(COURSE_VALIDATION_RULES.MIN_INSTRUCTOR_BIO_LENGTH)
      .max(COURSE_VALIDATION_RULES.MAX_INSTRUCTOR_BIO_LENGTH)
      .transform((val) => val.replace(/\s+/g, " "))
      .nullable(),
    title: z
      .string()
      .trim()
      .min(COURSE_VALIDATION_RULES.MIN_INSTRUCTOR_TITLE_LENGTH)
      .max(COURSE_VALIDATION_RULES.MAX_INSTRUCTOR_TITLE_LENGTH)
      .transform((val) => val.replace(/\s+/g, " "))
      .nullable(),
    featured: z.boolean().default(false),
  }),
);

const courseLevelEnum = z.nativeEnum(CourseLevel);

// Course ID Schema with strict CUID validation
export const CourseIdSchema = z
  .object({
    id: z
      .string()
      .regex(
        COURSE_VALIDATION_RULES.ASSET_ID_PATTERN,
        "Invalid course ID format",
      )
      .describe("Course ID in CUID format"),
  })
  .strict();

// Create Course Schema with optimized validation
export const CreateCourseSchema = z
  .object({
    title: titleSchema,
    categoryId: z
      .number()
      .int()
      .positive("Category ID must be a positive integer")
      .describe("Course category ID"),
  })
  .strict();

// Update Course Schema with validation
export const UpdateCourseSchema = z
  .object({
    title: titleSchema,
    subtitle: subtitleSchema,
    description: descriptionSchema,
    categoryId: z
      .number()
      .int()
      .positive("Category ID must be a positive integer")
      .describe("Course category ID"),
    price: priceSchema.optional().default(0),
    discountPrice: discountPriceSchema.optional(),
    language: z
      .string()
      .trim()
      .min(COURSE_VALIDATION_RULES.MIN_LANGUAGE_LENGTH)
      .max(COURSE_VALIDATION_RULES.MAX_LANGUAGE_LENGTH)
      .regex(
        COURSE_VALIDATION_RULES.LANGUAGE_PATTERN,
        "Invalid language format",
      )
      .default(COURSE_VALIDATION_RULES.DEFAULT_LANGUAGE)
      .describe("Course language"),
    level: courseLevelEnum.default(CourseLevel.ALL_LEVELS),
    learningGoals: learningGoalsSchema.optional().default([]),
    requirements: requirementsSchema.optional().default([]),
    instructors: z
      .array(instructorSchema)
      .min(COURSE_VALIDATION_RULES.MIN_INSTRUCTORS)
      .max(COURSE_VALIDATION_RULES.MAX_INSTRUCTORS)
      .optional(),
    thumbnailId: z
      .string()
      .regex(
        COURSE_VALIDATION_RULES.ASSET_ID_PATTERN,
        "Invalid asset ID format",
      )
      .optional()
      .describe("Course thumbnail asset ID"),
    previewVideoId: z
      .string()
      .regex(
        COURSE_VALIDATION_RULES.ASSET_ID_PATTERN,
        "Invalid asset ID format",
      )
      .optional()
      .describe("Course preview video asset ID"),
  })
  .strict()
  .partial();

// Create DTOs from schemas with performance optimization
export class CourseIdDto extends createZodDto(CourseIdSchema) {}
export class CreateCourseDto extends createZodDto(CreateCourseSchema) {}
export class UpdateCourseDto extends createZodDto(UpdateCourseSchema) {}
