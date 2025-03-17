import { createZodDto } from "nestjs-zod";
import { z } from "zod";

/**
 * Schema for updating lesson progress
 */
const ProgressUpdateSchema = z
  .object({
    enrollmentId: z
      .string()
      .trim()
      .min(1, { message: "Enrollment ID is required" })
      .describe("ID of the enrollment to update progress for"),

    progressPercentage: z
      .number()
      .min(0)
      .max(100)
      .optional()
      .describe("Updated progress percentage for this lesson"),

    isCompleted: z
      .boolean()
      .optional()
      .describe("Whether the lesson is marked as completed"),

    timeSpentSeconds: z
      .number()
      .int()
      .min(0)
      .optional()
      .describe("Additional time spent on the lesson in seconds"),

    watchedSeconds: z
      .number()
      .int()
      .min(0)
      .optional()
      .describe("Additional video seconds watched"),

    lastPositionSeconds: z
      .number()
      .int()
      .min(0)
      .optional()
      .describe("Last position in the video/content in seconds"),
  })
  .strict()
  .refine(
    (data) =>
      data.progressPercentage !== undefined ||
      data.isCompleted !== undefined ||
      data.timeSpentSeconds !== undefined ||
      data.watchedSeconds !== undefined ||
      data.lastPositionSeconds !== undefined,
    {
      message: "At least one progress field must be provided",
      path: ["progress"],
    },
  );

/**
 * DTO for updating lesson progress
 */
export class LessonProgressUpdateDto extends createZodDto(
  ProgressUpdateSchema,
) {}
