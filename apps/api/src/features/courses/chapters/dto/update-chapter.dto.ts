import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const UpdateChapterSchema = z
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
      .describe("Chapter title"),

    description: z
      .string()
      .trim()
      .min(10, "Description must be at least 10 characters long")
      .max(1000, "Description cannot exceed 1000 characters")
      .optional()
      .nullable()
      .describe("Chapter description"),

    content: z
      .string()
      .trim()
      .min(10, "Content must be at least 10 characters long")
      .optional()
      .nullable()
      .describe("Chapter content"),

    videoAssetId: z
      .string()
      .trim()
      .optional()
      .nullable()
      .describe("Video asset ID"),

    durationSeconds: z
      .number()
      .int()
      .min(1, "Duration must be at least 1 second")
      .max(14400, "Duration cannot exceed 4 hours (14400 seconds)")
      .optional()
      .describe("Chapter duration in seconds"),

    isPreview: z
      .boolean()
      .optional()
      .describe("Whether this chapter is available for preview"),
  })
  .strict();

export class UpdateChapterDto extends createZodDto(UpdateChapterSchema) {}
