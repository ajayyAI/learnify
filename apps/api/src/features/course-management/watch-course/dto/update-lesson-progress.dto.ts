import { createZodDto } from "nestjs-zod";
import { z } from "zod";

// Preprocessing helper to convert empty strings to undefined or parse numbers
const toNumber = (val: unknown) => {
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (trimmed === "") return undefined;
    const parsed = Number.parseInt(trimmed, 10);
    return Number.isNaN(parsed) ? undefined : parsed;
  }
  return val;
};

/**
 * Zod schema for updating lesson progress
 */
export const UpdateLessonProgressSchema = z
  .object({
    lastPositionSeconds: z
      .preprocess(toNumber, z.number().int().min(0).optional())
      .describe("Last position in seconds"),

    scrollPercent: z
      .preprocess(toNumber, z.number().int().min(0).max(100).optional())
      .describe("Scroll Percent in seconds"),

    progressPercentage: z
      .preprocess(toNumber, z.number().int().min(0).max(100))
      .describe("Progress percentage (0-100)"),

    durationSeconds: z
      .preprocess(toNumber, z.number().int().positive().optional())
      .describe("Lesson duration in seconds (optional)"),
  })
  .strict();

/**
 * DTO for updating lesson progress using Zod + class-transformer
 */
export class UpdateLessonProgressDto extends createZodDto(
  UpdateLessonProgressSchema,
) {}
