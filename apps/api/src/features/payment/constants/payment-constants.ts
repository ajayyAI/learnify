/**
 * Payment-related constants for use across the application
 */

/**
 * Webhook event types from Razorpay
 */
export const RAZORPAY_WEBHOOK_EVENTS = {
  PAYMENT_AUTHORIZED: "payment.authorized",
  PAYMENT_CAPTURED: "payment.captured",
  PAYMENT_FAILED: "payment.failed",
  REFUND_CREATED: "refund.created",
  REFUND_PROCESSED: "refund.processed",
  REFUND_FAILED: "refund.failed",
  ORDER_PAID: "order.paid",
} as const;

/**
 * Maximum age in hours for valid webhook events
 */
export const MAX_WEBHOOK_EVENT_AGE_HOURS = 24;

/**
 * Minimum refund amount in INR
 */
export const MIN_REFUND_AMOUNT = 1;

/**
 * Maximum payment amount in INR for standard validation
 */
export const MAX_PAYMENT_AMOUNT = 1000000;

/**
 * Maximum age in days for refundable payments
 */
export const MAX_REFUND_AGE_DAYS = 90;

/**
 * HTTP Status Codes for payment-related responses
 */
export const PAYMENT_HTTP_STATUS = {
  PAYMENT_REQUIRED: 402,
  PAYMENT_CONFLICT: 409,
  PAYMENT_FORBIDDEN: 403,
  PAYMENT_NOT_FOUND: 404,
  PAYMENT_COMPLETED: 200,
  PAYMENT_PROCESSING: 202,
} as const;

/**
 * Payment idempotency key prefix
 */
export const PAYMENT_IDEMPOTENCY_PREFIX = "payment_idempotency";

/**
 * Refund idempotency key prefix
 */
export const REFUND_IDEMPOTENCY_PREFIX = "refund_idempotency";

/**
 * Webhook signature header name
 */
export const WEBHOOK_SIGNATURE_HEADER = "x-razorpay-signature";

/**
 * Payment metadata key for storing original payment request
 */
export const PAYMENT_REQUEST_METADATA_KEY = "originalRequest";

/**
 * Payment metadata key for tracking enrollment status changes
 */
export const ENROLLMENT_STATUS_METADATA_KEY = "enrollmentStatusChanges";

/**
 * Payment metadata key for webhook event IDs
 */
export const WEBHOOK_EVENT_ID_METADATA_KEY = "processedWebhookEvents";
