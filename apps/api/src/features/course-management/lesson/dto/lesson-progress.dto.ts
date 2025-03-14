import { createZodDto } from "nestjs-zod";
import { z } from "zod";

/**
 * Schema for creating/updating lesson progress
 */
const LessonProgressSchema = z
  .object({
    lessonId: z
      .string()
      .trim()
      .min(1, { message: "Lesson ID is required" })
      .describe("ID of the lesson"),

    isCompleted: z
      .boolean()
      .default(false)
      .describe("Whether the lesson is marked as completed"),

    progressPercentage: z
      .number()
      .int()
      .min(0)
      .max(100)
      .default(0)
      .describe("Percentage of the lesson completed"),

    timeSpentSeconds: z
      .number()
      .int()
      .min(0)
      .default(0)
      .describe("Total time spent on the lesson in seconds"),

    watchedSeconds: z
      .number()
      .int()
      .min(0)
      .default(0)
      .describe("Total video seconds watched"),

    lastPositionSeconds: z
      .number()
      .int()
      .min(0)
      .default(0)
      .describe("Last position in the video/content in seconds"),
  })
  .strict();

/**
 * DTO for creating/updating lesson progress
 */
export class LessonProgressDto extends createZodDto(LessonProgressSchema) {}
