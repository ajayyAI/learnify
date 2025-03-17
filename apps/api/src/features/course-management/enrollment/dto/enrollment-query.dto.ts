import {
  emptyStringToUndefined,
  toBoolean,
  toNumberOrUndefined,
  toTrimmedStringOrUndefined,
} from "@/core/utils";
import { EnrollmentStatus } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";

const EnrollmentQuerySchema = z
  .object({
    skip: z
      .preprocess(toNumberOrUndefined, z.number().int().min(0).default(0))
      .describe("Number of items to skip for pagination"),

    take: z
      .preprocess(
        toNumberOrUndefined,
        z.number().int().min(1).max(100).default(10),
      )
      .describe("Number of items to take for pagination"),

    orderByField: z
      .preprocess(
        emptyStringToUndefined,
        z
          .enum([
            "enrolledAt",
            "lastAccessedAt",
            "progressPercentage",
            "updatedAt",
          ])
          .default("enrolledAt"),
      )
      .describe("Field to order enrollments by"),

    orderByDirection: z
      .preprocess(
        emptyStringToUndefined,
        z.enum(["asc", "desc"]).default("desc"),
      )
      .describe("Direction of ordering"),

    userId: z
      .preprocess(toTrimmedStringOrUndefined, z.string().optional())
      .describe("Filter by user ID"),

    courseId: z
      .preprocess(toTrimmedStringOrUndefined, z.string().optional())
      .describe("Filter by course ID"),

    status: z
      .preprocess(
        emptyStringToUndefined,
        z.nativeEnum(EnrollmentStatus).optional(),
      )
      .describe("Filter by enrollment status"),

    includeProgress: z
      .preprocess(toBoolean, z.boolean().default(false))
      .describe("Include lesson progress in the response"),

    includeCertificate: z
      .preprocess(toBoolean, z.boolean().default(false))
      .describe("Include certificate data in the response"),

    activeOnly: z
      .preprocess(toBoolean, z.boolean().default(false))
      .describe("Filter to show only active enrollments"),

    completedAfter: z
      .preprocess(emptyStringToUndefined, z.string().datetime().optional())
      .describe("Filter to show enrollments completed after this date"),

    enrolledAfter: z
      .preprocess(emptyStringToUndefined, z.string().datetime().optional())
      .describe("Filter to show enrollments created after this date"),

    enrolledBefore: z
      .preprocess(emptyStringToUndefined, z.string().datetime().optional())
      .describe("Filter to show enrollments created before this date"),
  })
  .strict();

/**
 * DTO for querying enrollments with filtering and pagination
 */
export class EnrollmentQueryDto extends createZodDto(EnrollmentQuerySchema) {}
