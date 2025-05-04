import { createZodDto } from "nestjs-zod";
import { z } from "zod";

/**
 * Schema for creating a refund
 */
export const CreateRefundSchema = z.object({
  paymentId: z
    .string()
    .trim()
    .min(1, { message: "Provider payment ID to refund is required" })
    .describe("Provider payment ID to refund (e.g. pay_JE8DfUQxNhgVkM)"),

  amount: z
    .number()
    .min(1, { message: "Amount must be at least 1" })
    .optional()
    .describe(
      "Amount to refund (optional, if not provided, full amount will be refunded)",
    ),

  reason: z.string().optional().describe("Reason for the refund"),

  instant: z
    .boolean()
    .default(false)
    .describe("Whether to process the refund instantly (if available)"),
});

/**
 * DTO for creating a refund, generated from Zod schema
 */
export class CreateRefundDto extends createZodDto(CreateRefundSchema) {
  readonly paymentId: string;
  readonly amount?: number;
  readonly reason?: string;
  readonly instant: boolean;
}
