import { z } from "zod";
import { RazorpayWebhookEvent } from "../constants";

/**
 * Schema for payment entity in webhook payload
 * Based on Razorpay API documentation
 */
const WebhookPaymentEntitySchema = z.object({
  id: z.string().describe("Payment ID"),
  entity: z.string().describe("Entity type, always 'payment'"),
  amount: z.number().describe("Payment amount in smallest currency unit"),
  currency: z.string().describe("Currency code (e.g., INR)"),
  status: z
    .string()
    .describe("Payment status (e.g., authorized, captured, failed)"),
  order_id: z.string().describe("Associated order ID"),
  invoice_id: z.string().nullable().describe("Associated invoice ID if any"),
  international: z.boolean().describe("Whether payment is international"),
  method: z.string().describe("Payment method (e.g., card, netbanking, upi)"),
  amount_refunded: z.number().describe("Amount refunded if any"),
  amount_transferred: z
    .number()
    .optional()
    .describe("Amount transferred to account"),
  refund_status: z.string().nullable().describe("Refund status if any"),
  captured: z.boolean().describe("Whether payment is captured"),
  description: z.string().nullable().describe("Payment description"),
  card_id: z.string().nullable().describe("Card ID for card payments"),
  bank: z.string().nullable().describe("Bank name for netbanking"),
  wallet: z.string().nullable().describe("Wallet name for wallet payments"),
  vpa: z.string().nullable().describe("VPA for UPI payments"),
  email: z.string().describe("Customer email"),
  contact: z.string().describe("Customer contact"),
  notes: z.record(z.string()).or(z.array(z.any())).describe("Custom notes"),
  fee: z.number().nullable().describe("Fee charged"),
  tax: z.number().nullable().describe("Tax on fee"),
  error_code: z.string().nullable().describe("Error code if payment failed"),
  error_description: z.string().nullable().describe("Error description"),
  error_source: z.string().nullable().describe("Error source"),
  error_step: z.string().nullable().describe("Error step"),
  error_reason: z.string().nullable().describe("Error reason"),
  acquirer_data: z
    .object({
      bank_transaction_id: z
        .string()
        .nullable()
        .describe("Bank transaction ID"),
    })
    .describe("Acquirer data"),
  created_at: z.number().describe("Timestamp of creation"),
});

/**
 * Schema for order entity in webhook payload
 * Based on Razorpay API documentation
 */
const WebhookOrderEntitySchema = z.object({
  id: z.string().describe("Order ID"),
  entity: z.string().describe("Entity type, always 'order'"),
  amount: z.number().describe("Order amount in smallest currency unit"),
  amount_paid: z.number().describe("Amount paid"),
  amount_due: z.number().describe("Amount due"),
  currency: z.string().describe("Currency code (e.g., INR)"),
  receipt: z.string().nullable().describe("Receipt number"),
  offer_id: z.string().nullable().optional().describe("Offer ID if any"),
  status: z.string().describe("Order status"),
  attempts: z.number().describe("Number of payment attempts"),
  notes: z.record(z.string()).or(z.array(z.any())).describe("Custom notes"),
  created_at: z.number().describe("Timestamp of creation"),
});

/**
 * Schema for refund entity in webhook payload
 * Based on Razorpay API documentation
 */
const WebhookRefundEntitySchema = z.object({
  id: z.string().describe("Refund ID"),
  entity: z.string().describe("Entity type, always 'refund'"),
  amount: z.number().describe("Refund amount in smallest currency unit"),
  currency: z.string().describe("Currency code (e.g., INR)"),
  payment_id: z.string().describe("Associated payment ID"),
  notes: z.record(z.string()).or(z.array(z.any())).describe("Custom notes"),
  receipt: z.string().nullable().optional().describe("Receipt number"),
  acquirer_data: z
    .object({
      arn: z
        .string()
        .nullable()
        .optional()
        .describe("Acquirer reference number"),
    })
    .describe("Acquirer data"),
  created_at: z.number().describe("Timestamp of creation"),
  batch_id: z.string().nullable().optional().describe("Batch ID for refund"),
  status: z.string().describe("Refund status"),
  speed_processed: z.string().describe("Speed at which refund was processed"),
  speed_requested: z.string().describe("Speed at which refund was requested"),
});

/**
 * Schema for payment object in webhook payload
 */
const WebhookPaymentSchema = z.object({
  entity: WebhookPaymentEntitySchema,
});

/**
 * Schema for order object in webhook payload
 */
const WebhookOrderSchema = z.object({
  entity: WebhookOrderEntitySchema,
});

/**
 * Schema for refund object in webhook payload
 */
const WebhookRefundSchema = z.object({
  entity: WebhookRefundEntitySchema,
});

/**
 * Schema for Razorpay webhook event payload
 * Based on Razorpay API documentation
 */
export const WebhookPayloadSchema = z.object({
  entity: z.string().describe("Entity type, always 'event'"),
  account_id: z.string().describe("Razorpay account ID"),
  event: z
    .nativeEnum(RazorpayWebhookEvent)
    .describe("Event type from Razorpay"),
  contains: z.array(z.string()).describe("Entities contained in the payload"),
  event_id: z
    .string()
    .optional()
    .describe("Unique identifier for the webhook event"),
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
export class WebhookPayloadDto {
  event: string;
  payload: Record<string, unknown>;
  private readonly eventId?: string;

  constructor(data: Record<string, unknown>) {
    this.event = data.event as string;
    this.payload = data;
    this.eventId = data.event_id as string;
  }

  /**
   * Get a unique event ID for idempotency
   * @returns Event ID string
   */
  getEventId(): string {
    // Use the event_id if provided by Razorpay (preferred for idempotency)
    if (this.eventId) {
      return this.eventId;
    }

    // For payment events, use payment ID as part of the event ID
    if (this.event.startsWith("payment.") && this.payload.payment) {
      // biome-ignore  lint/suspicious/noExplicitAny: <explanation>
      const payment = (this.payload.payment as any)?.entity;
      if (payment?.id) {
        return `${this.event}_${payment.id}`;
      }
    }

    // For order events, use order ID as part of the event ID
    if (this.event.startsWith("order.") && this.payload.order) {
      // biome-ignore  lint/suspicious/noExplicitAny: <explanation>
      const order = (this.payload.order as any)?.entity;
      if (order?.id) {
        return `${this.event}_${order.id}`;
      }
    }

    // For refund events, use refund ID as part of the event ID
    if (this.event.startsWith("refund.") && this.payload.refund) {
      // biome-ignore  lint/suspicious/noExplicitAny: <explanation>
      const refund = (this.payload.refund as any)?.entity;
      if (refund?.id) {
        return `${this.event}_${refund.id}`;
      }
    }

    // Fallback to timestamp-based ID (less reliable for idempotency)
    return `${this.event}_${Date.now()}`;
  }
}
