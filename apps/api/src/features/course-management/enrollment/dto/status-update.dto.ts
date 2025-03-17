import { EnrollmentStatus } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";

/**
 * Schema for updating enrollment status
 */
const StatusUpdateSchema = z
  .object({
    status: z
      .nativeEnum(EnrollmentStatus)
      .describe("New status for the enrollment"),

    reason: z
      .string()
      .trim()
      .max(500)
      .optional()
      .describe("Optional reason for the status change"),
  })
  .strict();

/**
 * DTO for updating enrollment status
 */
export class StatusUpdateDto extends createZodDto(StatusUpdateSchema) {}
