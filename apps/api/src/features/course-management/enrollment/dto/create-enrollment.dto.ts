import { EnrollmentStatus } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";

/**
 * Schema for creating a new enrollment
 */
export const CreateEnrollmentSchema = z
  .object({
    userId: z
      .string()
      .trim()
      .min(1, { message: "User ID is required" })
      .describe("ID of the user enrolling in the course"),

    courseId: z
      .string()
      .trim()
      .min(1, { message: "Course ID is required" })
      .describe("ID of the course to enroll in"),

    status: z
      .nativeEnum(EnrollmentStatus)
      .default(EnrollmentStatus.ACTIVE)
      .describe(
        "Status of the enrollment (ACTIVE, PAUSED, COMPLETED, EXPIRED)",
      ),

    expiresAt: z
      .string()
      .datetime()
      .optional()
      .describe("Date when the enrollment expires, if any"),

    progressPercentage: z
      .number()
      .min(0)
      .max(100)
      .default(0)
      .describe("Current progress percentage in the course"),

    lastLessonId: z
      .string()
      .trim()
      .optional()
      .describe("ID of the last accessed lesson"),
  })
  .strict();

/**
 * DTO for creating a new enrollment
 */
export class CreateEnrollmentDto extends createZodDto(CreateEnrollmentSchema) {}
