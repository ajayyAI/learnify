/**
 * Webhook response status codes
 * According to Razorpay docs, any non-2xx response is considered a failure
 * and will trigger a retry
 */
export enum WebhookResponseStatus {
  SUCCESS = 200,
  ALREADY_PROCESSED = 200, // Return 200 even for duplicates to prevent retries
  BAD_REQUEST = 400,
  UNAUTHORIZED = 401,
  SERVER_ERROR = 500,
}

/**
 * Webhook processing status
 * Used to track the status of webhook processing in the database
 */
export enum WebhookProcessingStatus {
  PENDING = "PENDING",
  PROCESSED = "PROCESSED",
  FAILED = "FAILED",
}

/**
 * Webhook event types from Razorpay
 * These are the events we handle in our application
 */
export enum RazorpayWebhookEvent {
  PAYMENT_AUTHORIZED = "payment.authorized",
  PAYMENT_CAPTURED = "payment.captured",
  PAYMENT_FAILED = "payment.failed",
  ORDER_PAID = "order.paid",
  REFUND_CREATED = "refund.created",
  REFUND_PROCESSED = "refund.processed",
  REFUND_FAILED = "refund.failed",
  REFUND_SPEED_CHANGED = "refund.speed_changed",
}

/**
 * Webhook retry configuration
 * Based on Razorpay's exponential backoff policy
 */
export const WEBHOOK_RETRY_CONFIG = {
  MAX_RETRIES: 24, // Razorpay retries for 24 hours
  INITIAL_RETRY_DELAY_MS: 60000, // 1 minute
  MAX_RETRY_DELAY_MS: 3600000, // 1 hour
};

/**
 * Header names for webhook requests
 */
export const WEBHOOK_HEADERS = {
  SIGNATURE: "x-razorpay-signature",
  EVENT_ID: "x-razorpay-event-id",
};

/**
 * Payment metadata keys
 * Used for storing additional information in the payment metadata field
 */
export const PAYMENT_METADATA = {
  CLIENT_VERIFIED: "clientVerified",
  WEBHOOK_PROCESSED: "webhookProcessed",
  WEBHOOK_EVENTS: "processedEvents",
  REFUND_ID: "refundId",
  REFUND_STATUS: "refundStatus",
  REFUND_CREATED_AT: "refundCreatedAt",
  REFUND_PROCESSED_AT: "refundProcessedAt",
  REFUND_FAILED_AT: "refundFailedAt",
};
