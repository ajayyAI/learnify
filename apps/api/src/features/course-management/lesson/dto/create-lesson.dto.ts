import { ContentType } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";

/**
 * Schema for document-type lesson content
 */
const DocumentContentSchema = z.object({
  // Document format type
  format: z
    .enum(["markdown", "html", "richtext"])
    .describe("Format of the document content"),

  // Main document content
  body: z
    .string()
    .min(1, { message: "Document body is required" })
    .describe("The main textual content of the document"),

  // Basic metadata
  readingTimeMinutes: z
    .number()
    .int()
    .min(1)
    .optional()
    .describe("Estimated time to read the document in minutes"),

  author: z.string().optional().describe("Author of the document content"),

  lastUpdated: z
    .string()
    .datetime()
    .optional()
    .describe("ISO datetime when the document was last updated"),

  // Simple resources list
  resources: z
    .array(
      z.object({
        type: z.enum(["link", "attachment"]),
        title: z.string().min(1),
        url: z.string().url().optional(),
        assetId: z.string().optional(),
      }),
    )
    .optional()
    .describe("Related resources for the document"),

  // Basic display options
  showTableOfContents: z
    .boolean()
    .default(false)
    .describe("Whether to display a table of contents"),
});

// Discriminated union for lesson content based on content type
export const LessonContentSchema = z.discriminatedUnion("contentType", [
  z.object({
    contentType: z.literal(ContentType.DOCUMENT),
    data: DocumentContentSchema,
  }),
  // Add other content types here as needed
]);

export const baseCreateLessonSchema = z
  .object({
    chapterId: z
      .string()
      .trim()
      .min(1, { message: "Chapter ID is required" })
      .describe("ID of the chapter this lesson belongs to"),
    title: z
      .string()
      .trim()
      .min(1, { message: "Title is required" })
      .max(100, { message: "Title cannot exceed 100 characters" })
      .describe("Lesson title"),
    description: z.string().trim().optional().describe("Lesson description"),
    contentType: z
      .nativeEnum(ContentType)
      .describe("Type of content (VIDEO, DOCUMENT, QUIZ, ASSIGNMENT)"),
    displayOrder: z
      .number()
      .int()
      .min(0, { message: "Display order must be a non-negative integer" })
      .optional()
      .describe(
        "Order of the lesson within the chapter (auto-assigned if not provided)",
      ),
    isFreePreview: z
      .boolean()
      .optional()
      .default(false)
      .describe("Whether this lesson is available as a free preview"),
    content: LessonContentSchema.optional().describe(
      "Type-specific content for the lesson",
    ),
    durationSeconds: z
      .number()
      .int()
      .min(0)
      .optional()
      .describe("Duration of the lesson in seconds"),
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
    message: "Content type in content object must match lesson contentType",
    path: ["content", "contentType"],
  },
);

export type LessonContent = z.infer<typeof LessonContentSchema>;

export class CreateLessonDto extends createZodDto(CreateLessonSchema) {}
