/**
 * Entity for storing webhook events to ensure idempotency
 * This helps prevent duplicate processing of webhooks when scaling to multiple instances
 */
export interface WebhookEvent {
  /**
   * Unique identifier for the webhook event
   * This is provided by Razorpay in the webhook payload
   */
  id: string;

  /**
   * The event type (e.g., payment.captured, order.paid)
   */
  event: string;

  /**
   * Raw payload of the webhook event
   * Stored for audit and debugging purposes
   */
  payload: string;

  /**
   * Processing status of the webhook
   * Used to track if the webhook has been processed successfully
   */
  status: string;

  /**
   * Number of processing attempts
   * Used to track retries in case of failures
   */
  attempts: number;

  /**
   * Error message if processing failed
   */
  errorMessage?: string;

  /**
   * Timestamp when the webhook was received
   */
  receivedAt: Date;

  /**
   * Timestamp when the webhook was processed
   */
  processedAt?: Date;

  /**
   * Timestamp when the webhook was last attempted to be processed
   */
  lastAttemptAt?: Date;
}
