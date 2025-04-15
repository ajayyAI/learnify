import { ContentType } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";

/**
 * Schema for document-type lesson content data
 */
export const DocumentContentDataSchema = z.object({
  format: z
    .enum(["markdown", "html", "richtext"])
    .describe(
      "Format of the document content ('richtext' implies HTML from editor)",
    ),

  body: z
    .string()
    .min(1, { message: "Document body cannot be empty" })
    .describe(
      "The main content (HTML for 'html'/'richtext', Markdown for 'markdown')",
    ),

  readingTimeMinutes: z
    .number()
    .int()
    .min(1)
    .optional()
    .describe("Estimated reading time in minutes (optional)"),

  lastUpdated: z
    .string()
    .datetime({ message: "Must be a valid ISO 8601 date string" })
    .optional()
    .describe(
      "ISO datetime when the document was last updated (optional, defaults to now on save)",
    ),
});

export const LessonContentSchemas = {
  [ContentType.DOCUMENT]: DocumentContentDataSchema,
};

/**
 * Schema for content field that will be properly exposed in OpenAPI
 */
export const ContentSchema = z
  .object({
    format: z
      .enum(["markdown", "html", "richtext"])
      .optional()
      .describe("Format of the document content"),
    body: z.string().optional().describe("The main content text"),
    readingTimeMinutes: z
      .number()
      .int()
      .optional()
      .describe("Estimated reading time in minutes"),
    lastUpdated: z
      .string()
      .optional()
      .transform((val) => (val === "" ? undefined : val))
      .describe("ISO datetime when the document was last updated"),
  })
  .describe("Document content data");

export const baseCreateLessonSchema = z
  .object({
    chapterId: z.string().trim().min(1, { message: "Chapter ID is required" }),
    title: z
      .string()
      .trim()
      .min(1, { message: "Title is required" })
      .max(100, { message: "Title cannot exceed 100 characters" }),
    description: z
      .string()
      .trim()
      .max(500, { message: "Description cannot exceed 500 characters" })
      .optional(),
    contentType: z
      .nativeEnum(ContentType)
      .describe("Type of content (VIDEO, DOCUMENT, QUIZ, ASSIGNMENT)"),
    displayOrder: z
      .number()
      .int()
      .min(0, { message: "Display order must be a non-negative integer" })
      .optional()
      .describe("Order within the chapter (auto-assigned if not provided)"),
    isFreePreview: z
      .boolean()
      .optional()
      .describe("Whether this lesson is a free preview"),
    content: ContentSchema.optional().describe(
      "Type-specific content data for the lesson",
    ),
    durationSeconds: z
      .number()
      .int()
      .min(0)
      .optional()
      .describe("Duration in seconds (e.g., for videos)"),
  })
  .strict();

type LessonData = z.infer<typeof baseCreateLessonSchema>;

export const CreateLessonSchema = baseCreateLessonSchema
  .refine(
    (data): data is LessonData => {
      if (data.contentType === ContentType.VIDEO && data.content) {
        return false;
      }

      if (data.contentType === ContentType.DOCUMENT && data.content) {
        try {
          const contentToValidate = { ...data.content };
          if (contentToValidate.lastUpdated === "") {
            contentToValidate.lastUpdated = undefined;
          }

          DocumentContentDataSchema.parse(contentToValidate);
          return true;
        } catch (_error) {
          return false;
        }
      }

      return true;
    },
    {
      message: "Content validation failed",
      path: ["content"],
    },
  )
  .superRefine((data, ctx) => {
    if (data.contentType === ContentType.VIDEO && data.content) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Content should not be provided for VIDEO type lessons",
        path: ["content"],
      });
    }
  });

export type DocumentContentData = z.infer<typeof DocumentContentDataSchema>;

export class CreateLessonDto extends createZodDto(CreateLessonSchema) {}
