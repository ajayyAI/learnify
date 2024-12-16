import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const ReorderChapterSchema = z
  .object({
    chapterIds: z
      .array(z.number().int().positive("Chapter ID must be a positive number"))
      .min(1, "At least one chapter ID is required")
      .describe("Array of chapter IDs in desired order"),
  })
  .strict();

export class ReorderChaptersDto extends createZodDto(ReorderChapterSchema) {}
