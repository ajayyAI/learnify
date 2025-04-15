import { ContentType } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";

/**
 * Schema for document-type lesson content data
 */
const DocumentContentDataSchema = z.object({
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

  author: z
    .string()
    .max(100)
    .optional()
    .describe("Author of the document content (optional)"),

  lastUpdated: z
    .string()
    .datetime({ message: "Must be a valid ISO 8601 date string" })
    .optional()
    .describe(
      "ISO datetime when the document was last updated (optional, defaults to now on save)",
    ),

  resources: z
    .array(
      z
        .object({
          type: z.enum(["link", "attachment"]),
          title: z.string().min(1).max(100),
          url: z.string().url().optional(),
          assetId: z.string().min(1).optional(),
        })
        .refine(
          (data) => {
            if (data.type === "link") return !!data.url;
            if (data.type === "attachment") return !!data.assetId;
            return false;
          },
          {
            message: "Link type requires url, Attachment type requires assetId",
          },
        ),
    )
    .max(20, { message: "Cannot exceed 20 resources" })
    .optional()
    .describe("Related resources (links or attachments, max 20)"),

  showTableOfContents: z
    .boolean()
    .optional()
    .describe("Whether to display a table of contents (optional)"),
});

export const LessonContentSchema = z.discriminatedUnion("contentType", [
  z.object({
    contentType: z.literal(ContentType.DOCUMENT),
    data: DocumentContentDataSchema,
  }),
]);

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
    content: LessonContentSchema.optional().describe(
      "Type-specific content data for the lesson (required for DOCUMENT type on publish)",
    ),
    durationSeconds: z
      .number()
      .int()
      .min(0)
      .optional()
      .describe("Duration in seconds (e.g., for videos)"),
  })
  .strict();

export const CreateLessonSchema = baseCreateLessonSchema.refine(
  (data) => {
    if (data.content) {
      return data.content.contentType === data.contentType;
    }
    return true;
  },
  {
    message: "Content object's contentType must match the lesson's contentType",
    path: ["content", "contentType"],
  },
);

export type LessonContent = z.infer<typeof LessonContentSchema>;
export type DocumentContentData = z.infer<typeof DocumentContentDataSchema>;

export class CreateLessonDto extends createZodDto(CreateLessonSchema) {}
