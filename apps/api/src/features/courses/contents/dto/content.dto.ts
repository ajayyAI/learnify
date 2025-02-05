import { ContentType } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";

// Constants
const ASSET_ID_PATTERN = /^c[a-z0-9]{24}$/;

// Base Content Schema for Creation
const BaseCreateContentSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters long")
    .max(100, "Title cannot exceed 100 characters"),
  type: z.enum([
    ContentType.VIDEO,
    ContentType.DOCUMENT,
    ContentType.QUIZ,
    ContentType.ASSIGNMENT,
  ]),
}).strict();

// Base Content Schema for Updates
const BaseContentSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters long")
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
});

// Individual Content Update Schemas
const VideoContentSchema = BaseContentSchema.extend({
  type: z.literal(ContentType.VIDEO),
  videoId: z.string().regex(ASSET_ID_PATTERN, "Invalid video asset ID format").optional(),
  duration: z.number().int().min(1, "Duration must be at least 1 second").optional(),
}).strict();

const DocumentContentSchema = BaseContentSchema.extend({
  type: z.literal(ContentType.DOCUMENT),
  content: z
    .string()
    .min(1, "Content cannot be empty")
    .max(50000, "Content cannot exceed 50000 characters")
    .optional(),
  attachments: z
    .array(
      z.string().regex(ASSET_ID_PATTERN, "Invalid attachment asset ID format"),
    )
    .max(10, "Cannot have more than 10 attachments")
    .optional(),
}).strict();

const QuizContentSchema = BaseContentSchema.extend({
  type: z.literal(ContentType.QUIZ),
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

const AssignmentContentSchema = BaseContentSchema.extend({
  type: z.literal(ContentType.ASSIGNMENT),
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

// Update Union Schema
const UpdateContentUnionSchema = z.discriminatedUnion("type", [
  VideoContentSchema,
  DocumentContentSchema,
  QuizContentSchema,
  AssignmentContentSchema,
]);

const CONTENT_ID_PATTERN = /^c[a-z0-9]{24}$/;

// Reorder Content Schema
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

function createContentDto<T extends z.ZodType>(schema: T) {
  return createZodDto(schema);
}

// DTO Classes
export class CreateContentDto extends createContentDto(BaseCreateContentSchema) {}
export class UpdateContentDto extends createContentDto(UpdateContentUnionSchema) {}
export class ReorderContentDto extends createContentDto(ReorderContentSchema) {}
