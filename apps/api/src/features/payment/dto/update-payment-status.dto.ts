import { PaymentStatus } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";

/**
 * Statuses that require a reason for the change
 */
const REASON_REQUIRED_STATUSES = [
  PaymentStatus.REFUNDED,
  PaymentStatus.PARTIALLY_REFUNDED,
  PaymentStatus.CANCELLED,
] as const;

/**
 * Schema for updating payment status (admin operation)
 */
export const UpdatePaymentStatusSchema = z
  .object({
    status: z.nativeEnum(PaymentStatus).describe("New payment status"),

    reason: z
      .string()
      .trim()
      .min(1, { message: "Reason is required" })
      .max(500, { message: "Reason cannot exceed 500 characters" })
      .describe("Reason for the status change"),

    notes: z
      .string()
      .trim()
      .max(1000, { message: "Notes cannot exceed 1000 characters" })
      .optional()
      .describe("Optional admin notes for the status change"),

    refundedAmount: z
      .number()
      .positive({ message: "Refunded amount must be positive" })
      .optional()
      .describe("Amount refunded for partial refunds"),
  })
  .superRefine((data, ctx) => {
    // Validate reason is provided for certain statuses
    if (
      REASON_REQUIRED_STATUSES.includes(
        data.status as (typeof REASON_REQUIRED_STATUSES)[number],
      ) &&
      (!data.reason || data.reason.trim().length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Reason is required for refunds and cancellations",
        path: ["reason"],
      });
    }

    // Validate refundedAmount is provided for partial refunds
    if (
      data.status === PaymentStatus.PARTIALLY_REFUNDED &&
      (data.refundedAmount === undefined || data.refundedAmount <= 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "A positive refunded amount is required for partial refunds",
        path: ["refundedAmount"],
      });
    }
  });

/**
 * DTO for updating payment status
 */
export class UpdatePaymentStatusDto extends createZodDto(
  UpdatePaymentStatusSchema,
) {
  /**
   * Check if the payment status change requires a reason
   * @returns boolean indicating if reason is required
   */
  needsReason(): boolean {
    return REASON_REQUIRED_STATUSES.includes(
      this.status as (typeof REASON_REQUIRED_STATUSES)[number],
    );
  }

  /**
   * Check if a payment status involves a refund
   * @returns boolean indicating if this is a refund operation
   */
  isRefund(): boolean {
    return (
      this.status === PaymentStatus.REFUNDED ||
      this.status === PaymentStatus.PARTIALLY_REFUNDED
    );
  }

  /**
   * Gets the refund amount (for refunds)
   * @param totalAmount - Original payment amount
   * @returns The amount to be refunded
   */
  getRefundAmount(totalAmount: number): number {
    if (this.status === PaymentStatus.PARTIALLY_REFUNDED) {
      return this.refundedAmount || 0;
    }
    if (this.status === PaymentStatus.REFUNDED) {
      return totalAmount;
    }
    return 0;
  }
}
