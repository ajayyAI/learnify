/**
 * Interface for payment webhook payload entities
 * Provides type safety for webhook payload processing
 */

/**
 * Common entity structure in webhook payloads
 */
export interface WebhookEntity {
  id: string;
  entity: Record<string, unknown>;
}

/**
 * Payment entity in webhook payloads
 */
export interface PaymentEntity extends WebhookEntity {
  entity: {
    id: string;
    order_id?: string;
    status?: string;
    amount?: number;
    currency?: string;
    method?: string;
    email?: string;
    contact?: string;
    created_at?: number;
    captured_at?: number;
    error_code?: string;
    error_description?: string;
    error_reason?: string;
    error_source?: string;
    error_step?: string;
    notes?: Record<string, string>;
    [key: string]: unknown;
  };
}

/**
 * Order entity in webhook payloads
 */
export interface OrderEntity extends WebhookEntity {
  entity: {
    id: string;
    amount?: number;
    currency?: string;
    status?: string;
    receipt?: string;
    notes?: Record<string, string>;
    created_at?: number;
    [key: string]: unknown;
  };
}

/**
 * Refund entity in webhook payloads
 */
export interface RefundEntity extends WebhookEntity {
  entity: {
    id: string;
    payment_id: string;
    amount?: number;
    currency?: string;
    status?: string;
    speed_processed?: string;
    speed_requested?: string;
    created_at?: number;
    notes?: Record<string, string>;
    [key: string]: unknown;
  };
}

/**
 * Complete webhook payload structure
 */
export interface WebhookPayload {
  payment?: PaymentEntity;
  order?: OrderEntity;
  refund?: RefundEntity;
  event?: string;
  [key: string]: unknown;
}
