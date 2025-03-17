import { createZodDto } from "nestjs-zod";
import { z } from "zod";
import { RAZORPAY_WEBHOOK_EVENTS } from "../constants/payment-constants";

/**
 * Schema for payment object in webhook payload
 */
const WebhookPaymentSchema = z.object({
  id: z.string(),
  entity: z.string(),
  amount: z.number(),
  currency: z.string(),
  status: z.string(),
  order_id: z.string(),
  invoice_id: z.string().nullable(),
  international: z.boolean(),
  method: z.string(),
  amount_refunded: z.number(),
  refund_status: z.string().nullable(),
  captured: z.boolean(),
  description: z.string().nullable(),
  card_id: z.string().nullable(),
  bank: z.string().nullable(),
  wallet: z.string().nullable(),
  vpa: z.string().nullable(),
  email: z.string(),
  contact: z.string(),
  fee: z.number(),
  tax: z.number(),
  error_code: z.string().nullable(),
  error_description: z.string().nullable(),
  error_source: z.string().nullable(),
  error_step: z.string().nullable(),
  error_reason: z.string().nullable(),
  created_at: z.number(),
});

/**
 * Schema for order object in webhook payload
 */
const WebhookOrderSchema = z.object({
  id: z.string(),
  entity: z.string(),
  amount: z.number(),
  amount_paid: z.number(),
  amount_due: z.number(),
  currency: z.string(),
  receipt: z.string(),
  status: z.string(),
  attempts: z.number(),
  notes: z.record(z.string()),
  created_at: z.number(),
});

/**
 * Schema for refund object in webhook payload
 */
const WebhookRefundSchema = z.object({
  id: z.string(),
  payment_id: z.string(),
  entity: z.string(),
  amount: z.number(),
  currency: z.string(),
  status: z.string(),
  speed_processed: z.string(),
  speed_requested: z.string(),
  notes: z.record(z.string()),
  receipt: z.string().nullable().optional(),
  batch_id: z.string().nullable().optional(),
  created_at: z.number(),
});

/**
 * Schema for Razorpay webhook event payload
 */
export const WebhookPayloadSchema = z.object({
  event: z
    .nativeEnum(RAZORPAY_WEBHOOK_EVENTS)
    .describe("Event type from Razorpay"),

  event_id: z.string().describe("Unique identifier for the webhook event"),

  payload: z
    .object({
      payment: WebhookPaymentSchema.optional(),
      order: WebhookOrderSchema.optional(),
      refund: WebhookRefundSchema.optional(),
    })
    .describe("Event payload data"),

  created_at: z.number().describe("Timestamp when the event was created"),
});

/**
 * DTO for Razorpay webhook event payload
 */
export class WebhookPayloadDto extends createZodDto(WebhookPayloadSchema) {
  /**
   * Extracts payment ID from the webhook payload
   */
  getPaymentId(): string | undefined {
    if (this.payload.payment) {
      return this.payload.payment.id;
    }
    if (this.payload.refund) {
      return this.payload.refund.payment_id;
    }
    return undefined;
  }

  /**
   * Checks if the webhook event is related to a successful payment
   */
  isSuccessfulPayment(): boolean {
    return (
      this.event === RAZORPAY_WEBHOOK_EVENTS.PAYMENT_CAPTURED ||
      this.event === RAZORPAY_WEBHOOK_EVENTS.ORDER_PAID
    );
  }

  /**
   * Checks if the webhook event is related to a failed payment
   */
  isFailedPayment(): boolean {
    return this.event === RAZORPAY_WEBHOOK_EVENTS.PAYMENT_FAILED;
  }

  /**
   * Checks if the webhook event is related to a refund
   */
  isRefund(): boolean {
    return (
      this.event === RAZORPAY_WEBHOOK_EVENTS.REFUND_PROCESSED ||
      this.event === RAZORPAY_WEBHOOK_EVENTS.REFUND_CREATED ||
      this.event === RAZORPAY_WEBHOOK_EVENTS.REFUND_FAILED
    );
  }
}
