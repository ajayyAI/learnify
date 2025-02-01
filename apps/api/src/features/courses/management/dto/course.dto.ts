import { CourseLevel } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";
import { COURSE_VALIDATION_RULES } from "../types/course.types";

// Reusable String Schema
const baseStringSchema = (max: number) =>
  z.string().trim().min(1, "Field cannot be empty").max(max);

const createTitleSchema = z
  .string()
  .trim()
  .min(
    COURSE_VALIDATION_RULES.MIN_TITLE_LENGTH,
    `Title must be at least ${COURSE_VALIDATION_RULES.MIN_TITLE_LENGTH} characters long`,
  )
  .max(COURSE_VALIDATION_RULES.MAX_TITLE_LENGTH)
  .regex(/^[\w\s\-.,!?&()]+$/, "Title contains invalid characters");

const updateTitleSchema = baseStringSchema(
  COURSE_VALIDATION_RULES.MAX_TITLE_LENGTH,
);

const updateInstructorSchema = z
  .object({
    instructorId: z
      .string()
      .regex(
        COURSE_VALIDATION_RULES.ASSET_ID_PATTERN,
        "Invalid instructor ID format",
      )
      .nonempty("Instructor ID is required"),
    bio: z
      .string()
      .trim()
      .max(COURSE_VALIDATION_RULES.MAX_INSTRUCTOR_BIO_LENGTH)
      .transform((val) => (val ? val.replace(/\s+/g, " ") : val))
      .nullable()
      .optional(),
    title: z
      .string()
      .trim()
      .max(COURSE_VALIDATION_RULES.MAX_INSTRUCTOR_TITLE_LENGTH)
      .transform((val) => (val ? val.replace(/\s+/g, " ") : val))
      .nullable()
      .optional(),
    featured: z.boolean().default(false).optional(),
  })
  .strict();

// Define an array schema for multiple instructors
const InstructorSchema = z
  .array(updateInstructorSchema)
  .max(
    COURSE_VALIDATION_RULES.MAX_INSTRUCTORS,
    `A course can have up to ${COURSE_VALIDATION_RULES.MAX_INSTRUCTORS} instructors`,
  );

// Course ID Schema
export const CourseIdSchema = z
  .object({
    id: z.string().regex(COURSE_VALIDATION_RULES.ASSET_ID_PATTERN),
  })
  .strict();

// Create Course Schema
export const CreateCourseSchema = z
  .object({
    title: createTitleSchema,
    categoryId: z.number().int().positive(),
  })
  .strict();

// Update Course Schema (For Frequent Updates)
export const UpdateCourseSchema = z
  .object({
    title: updateTitleSchema.optional(),
    subtitle: z
      .string()
      .trim()
      .max(COURSE_VALIDATION_RULES.MAX_SUBTITLE_LENGTH)
      .nullable()
      .optional(),
    description: z
      .string()
      .trim()
      .max(COURSE_VALIDATION_RULES.MAX_DESCRIPTION_LENGTH)
      .transform((val) => (val ? val.replace(/\s+/g, " ") : val))
      .nullable()
      .optional(),
    categoryId: z.number().int().positive().optional(),
    price: z
      .number()
      .min(COURSE_VALIDATION_RULES.MIN_PRICE)
      .max(COURSE_VALIDATION_RULES.MAX_PRICE)
      .transform((val) =>
        Number(val.toFixed(COURSE_VALIDATION_RULES.DECIMAL_PLACES)),
      )
      .optional(),
    discountPrice: z
      .number()
      .min(COURSE_VALIDATION_RULES.MIN_PRICE)
      .max(COURSE_VALIDATION_RULES.MAX_PRICE)
      .transform((val) =>
        Number(val.toFixed(COURSE_VALIDATION_RULES.DECIMAL_PLACES)),
      )
      .nullable()
      .optional(),
    language: z
      .string()
      .trim()
      .regex(COURSE_VALIDATION_RULES.LANGUAGE_PATTERN)
      .default(COURSE_VALIDATION_RULES.DEFAULT_LANGUAGE)
      .optional(),
    level: z.nativeEnum(CourseLevel).default(CourseLevel.ALL_LEVELS).optional(),
    learningGoals: z
      .array(
        z
          .string()
          .trim()
          .min(1, "Learning goal cannot be empty")
          .max(COURSE_VALIDATION_RULES.MAX_LEARNING_GOAL_LENGTH)
          .transform((val) => val.replace(/\s+/g, " ")),
      )
      .max(COURSE_VALIDATION_RULES.MAX_LEARNING_GOALS)
      .transform((arr) => [...new Set(arr.filter((item) => item.length > 0))])
      .optional(),
    requirements: z
      .array(
        z
          .string()
          .trim()
          .min(1, "Requirement cannot be empty")
          .max(COURSE_VALIDATION_RULES.MAX_REQUIREMENT_LENGTH)
          .transform((val) => val.replace(/\s+/g, " ")),
      )
      .max(COURSE_VALIDATION_RULES.MAX_REQUIREMENTS)
      .transform((arr) => [...new Set(arr.filter((item) => item.length > 0))])
      .optional(),
    thumbnailId: z
      .string()
      .regex(COURSE_VALIDATION_RULES.ASSET_ID_PATTERN)
      .nullable()
      .optional(),
    previewVideoId: z
      .string()
      .regex(COURSE_VALIDATION_RULES.ASSET_ID_PATTERN)
      .nullable()
      .optional(),
  })
  .strict()
  .partial();

// Create DTOs from schemas
export class CourseIdDto extends createZodDto(CourseIdSchema) {}
export class CreateCourseDto extends createZodDto(CreateCourseSchema) {}
export class UpdateCourseDto extends createZodDto(UpdateCourseSchema) {}
export class UpdateInstructorDto extends createZodDto(InstructorSchema) {}
