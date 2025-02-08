import { ContentType } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const ASSET_ID_PATTERN = /^c[a-z0-9]{24}$/;

const BaseCreateContentSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title must be at least 1 characters long")
      .max(100, "Title cannot exceed 100 characters"),
    type: z.nativeEnum(ContentType),
  })
  .strict();

/** Base schema for updating content.
 *  All fields here are optional so that auto-save can update only the changed (dirty) fields.
 */
const BaseContentSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title must be at least 1 characters long")
      .max(100, "Title cannot exceed 100 characters")
      .optional(),
    description: z
      .string()
      .trim()
      .max(1000, "Description cannot exceed 1000 characters")
      .optional()
      .nullable(),
    isPreview: z.boolean().optional(),
    isFree: z.boolean().optional(),
    // type: z.nativeEnum(ContentType).optional(),
  })
  .strict();

/** Video content update schema */
export const VideoContentSchema = BaseContentSchema.extend({
  videoId: z
    .string()
    .regex(ASSET_ID_PATTERN, "Invalid video asset ID format")
    .optional(),
  duration: z
    .number()
    .int()
    .min(1, "Duration must be at least 1 second")
    .optional(),
}).strict();

/** Document content update schema */
export const DocumentContentSchema = BaseContentSchema.extend({
  content: z
    .object({
      text: z
        .string()
        .min(1, "Content cannot be empty")
        .max(50000, "Content cannot exceed 50000 characters")
        .optional(),
      attachments: z
        .array(
          z
            .string()
            .regex(ASSET_ID_PATTERN, "Invalid attachment asset ID format"),
        )
        .max(5, "Cannot have more than 5 attachments")
        .optional(),
    })
    .strict()
    .optional(),
}).strict();

/** Quiz content update schema */
const QuizContentSchema = BaseContentSchema.extend({
  questions: z
    .array(
      z.object({
        question: z
          .string()
          .min(1, "Question cannot be empty")
          .max(1000, "Question cannot exceed 1000 characters"),
        options: z
          .array(z.string().min(1).max(500))
          .min(2, "Must have at least 2 options")
          .max(6, "Cannot have more than 6 options"),
        correctOption: z.number().int().min(0),
        explanation: z
          .string()
          .max(1000, "Explanation cannot exceed 1000 characters")
          .optional(),
      }),
    )
    .min(1, "Must have at least 1 question")
    .max(50, "Cannot have more than 50 questions")
    .optional(),
  passingScore: z.number().int().min(0).max(100).optional(),
  timeLimit: z.number().int().min(0).max(180).optional(),
}).strict();

/** Assignment content update schema */
const AssignmentContentSchema = BaseContentSchema.extend({
  instructions: z
    .string()
    .min(1, "Instructions cannot be empty")
    .max(5000, "Instructions cannot exceed 5000 characters")
    .optional(),
  rubric: z
    .array(
      z.object({
        criterion: z
          .string()
          .min(1, "Criterion cannot be empty")
          .max(200, "Criterion cannot exceed 200 characters"),
        points: z.number().int().min(0).max(100),
        description: z
          .string()
          .max(1000, "Description cannot exceed 1000 characters")
          .optional(),
      }),
    )
    .max(10, "Cannot have more than 10 rubric criteria")
    .optional(),
  dueDate: z.string().datetime().optional(),
  maxAttempts: z.number().int().min(1).max(10).optional(),
}).strict();

/** Schema for updating content based on its type.
 * The type field is optional to support partial updates.
 */
const UpdateContentSchema = z.union([
  VideoContentSchema,
  DocumentContentSchema,
  QuizContentSchema,
  AssignmentContentSchema,
]);

/** Regular expression for validating content IDs */
const CONTENT_ID_PATTERN = /^c[a-z0-9]{24}$/;

/** Schema for reordering content items.
 *  This schema is used when moving a content item relative to another.
 */
const ReorderContentSchema = z.object({
  sourceContentId: z
    .string()
    .regex(CONTENT_ID_PATTERN, "Invalid source content ID format")
    .describe("ID of the content to be moved"),
  targetContentId: z
    .string()
    .regex(CONTENT_ID_PATTERN, "Invalid target content ID format")
    .describe("ID of the content to be moved to"),
  position: z
    .enum(["before", "after"])
    .describe("Whether to place the source before or after the target"),
});

/** Helper to create a Zod DTO class from a schema */
function createContentDto<T extends z.ZodType>(schema: T) {
  return createZodDto(schema);
}

/** DTO class for creating content (if needed elsewhere) */
export class CreateContentDto extends createContentDto(
  BaseCreateContentSchema,
) {}

/** DTO class for updating content.
 *  This is the unified DTO that will validate auto-save or full update requests.
 */
export class UpdateContentDto extends createContentDto(UpdateContentSchema) {}

/** DTO class for reordering content items */
export class ReorderContentDto extends createContentDto(ReorderContentSchema) {}
