/**
 * Interface for payment metadata
 * Provides type safety for metadata fields used throughout the payment module
 */
export interface PaymentMetadata {
  /** Original order ID */
  orderId?: string;
  /** Provider-specific order ID */
  providerOrderId?: string;
  /** Idempotency key for preventing duplicate payments */
  idempotencyKey?: string;
  /** Flag indicating if the webhook has been processed */
  webhookProcessed?: boolean;
  /** Array of processed webhook event IDs */
  webhookEvents?: string[];
  /** Flag indicating if the payment was verified by the client */
  clientVerified?: boolean;
  /** Number of payment attempts made */
  paymentAttempts?: number;
  /** Additional provider-specific metadata */
  [key: string]: unknown;
}
