import { createZodDto } from "nestjs-zod";
import { z } from "zod";
/**
 * A schema for reordering a chapter by specifying its new position.
 */
export const ReorderChapterSchema = z
  .object({
    chapterId: z
      .string()
      .trim()
      .min(1, { message: "Chapter ID is required" })
      .describe("ID of the chapter to reorder"),
    courseId: z
      .string()
      .trim()
      .min(1, { message: "Course ID is required" })
      .describe("ID of the course this chapter belongs to"),
    newDisplayOrder: z
      .number()
      .int()
      .min(0, { message: "Display order must be a non-negative integer" })
      .describe("New display order for the chapter"),
  })
  .strict();

export class ReorderChapterDto extends createZodDto(ReorderChapterSchema) {}
