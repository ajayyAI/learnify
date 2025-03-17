import { PaymentProvider, PaymentStatus } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";

/**
 * Schema for payment query parameters with pagination and filtering
 */
export const PaymentQueryParamsSchema = z.object({
  page: z
    .number()
    .int()
    .positive()
    .default(1)
    .describe("Page number for pagination"),

  limit: z
    .number()
    .int()
    .positive()
    .max(100)
    .default(10)
    .describe("Number of items per page"),

  courseId: z.string().trim().optional().describe("Filter by course ID"),

  userId: z.string().trim().optional().describe("Filter by user ID"),

  status: z
    .nativeEnum(PaymentStatus)
    .optional()
    .describe("Filter by payment status"),

  provider: z
    .nativeEnum(PaymentProvider)
    .optional()
    .describe("Filter by payment provider"),

  sortBy: z
    .enum(["createdAt", "amount", "status", "completedAt", "refundedAt"])
    .default("createdAt")
    .describe("Field to sort by"),

  sortOrder: z.enum(["asc", "desc"]).default("desc").describe("Sort direction"),
});

/**
 * DTO for querying payments with pagination and filtering
 */
export class PaymentQueryDto extends createZodDto(PaymentQueryParamsSchema) {}
