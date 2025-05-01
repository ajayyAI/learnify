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
export const UpdateLessonProgressSchema = z.object({
  isCompleted: z
    .boolean()
    .optional()
    .describe("Whether the lesson is completed"),

  lastPositionSeconds: z
    .preprocess(toNumber, z.number().int().min(0).optional())
    .describe("Last position in seconds"),

  progressPercentage: z
    .preprocess(toNumber, z.number().int().min(0).max(100).optional())
    .describe("Progress percentage (0-100)"),

  timeSpentSeconds: z
    .preprocess(toNumber, z.number().int().min(0).optional())
    .describe("Time spent in seconds (incremental)"),

  watchedSeconds: z
    .preprocess(toNumber, z.number().int().min(0).optional())
    .describe("Watched seconds (incremental)"),
});

/**
 * DTO for updating lesson progress using Zod + class-transformer
 */
export class UpdateLessonProgressDto extends createZodDto(
  UpdateLessonProgressSchema,
) {}
