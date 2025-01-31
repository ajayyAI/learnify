import { CourseLevel } from '@learnify/types';
import { COURSE_VALIDATION_RULES } from '@learnify/types';
import { z } from 'zod';

// Lenient schemas for draft mode
const editTitleSchema = z
  .string()
  .max(
    COURSE_VALIDATION_RULES.MAX_TITLE_LENGTH,
    `Title must not exceed ${COURSE_VALIDATION_RULES.MAX_TITLE_LENGTH} characters`
  )
  .optional();

const editSubtitleSchema = z
  .string()
  .max(
    COURSE_VALIDATION_RULES.MAX_SUBTITLE_LENGTH,
    `Subtitle must not exceed ${COURSE_VALIDATION_RULES.MAX_SUBTITLE_LENGTH} characters`
  )
  .nullable()
  .optional();

const editDescriptionSchema = z
  .string()
  .max(
    COURSE_VALIDATION_RULES.MAX_DESCRIPTION_LENGTH,
    `Description must not exceed ${COURSE_VALIDATION_RULES.MAX_DESCRIPTION_LENGTH} characters`
  )
  .transform((val) => val.replace(/\s+/g, ' '))
  .nullable()
  .optional();

const editInstructorSchema = z.object({
  instructorId: z.string(),
  bio: z
    .string()
    .max(COURSE_VALIDATION_RULES.MAX_INSTRUCTOR_BIO_LENGTH)
    .transform((val) => val.replace(/\s+/g, ' '))
    .nullable()
    .optional(),
  title: z
    .string()
    .max(COURSE_VALIDATION_RULES.MAX_INSTRUCTOR_TITLE_LENGTH)
    .transform((val) => val.replace(/\s+/g, ' '))
    .nullable()
    .optional(),
  featured: z.boolean().default(false),
});

export const formSchema = z
  .object({
    title: editTitleSchema,
    subtitle: editSubtitleSchema,
    description: editDescriptionSchema,
    categoryId: z.number().int().optional(),
    price: z
      .number()
      .nonnegative('Price must be non-negative')
      .max(COURSE_VALIDATION_RULES.MAX_PRICE)
      .transform((val) =>
        Number(val.toFixed(COURSE_VALIDATION_RULES.DECIMAL_PLACES))
      )
      .optional(),
    discountPrice: z
      .number()
      .nonnegative('Discount price must be non-negative')
      .max(COURSE_VALIDATION_RULES.MAX_PRICE)
      .transform((val) =>
        Number(val.toFixed(COURSE_VALIDATION_RULES.DECIMAL_PLACES))
      )
      .nullable()
      .optional(),
    level: z.nativeEnum(CourseLevel).optional(),
    learningGoals: z
      .array(z.string().max(COURSE_VALIDATION_RULES.MAX_LEARNING_GOAL_LENGTH))
      .max(COURSE_VALIDATION_RULES.MAX_LEARNING_GOALS)
      .transform((arr) => [...new Set(arr)])
      .optional(),
    requirements: z
      .array(z.string().max(COURSE_VALIDATION_RULES.MAX_REQUIREMENT_LENGTH))
      .max(COURSE_VALIDATION_RULES.MAX_REQUIREMENTS)
      .transform((arr) => [...new Set(arr)])
      .optional(),
    thumbnailId: z
      .string()
      .regex(
        COURSE_VALIDATION_RULES.ASSET_ID_PATTERN,
        'Invalid asset ID format'
      )
      .nullable()
      .optional(),
    previewVideoId: z
      .string()
      .regex(
        COURSE_VALIDATION_RULES.ASSET_ID_PATTERN,
        'Invalid asset ID format'
      )
      .nullable()
      .optional(),
    instructors: z
      .array(editInstructorSchema)
      .max(COURSE_VALIDATION_RULES.MAX_INSTRUCTORS)
      .optional(),
  })
  .strict();

export type EditCourseFormValues = z.infer<typeof formSchema>;
