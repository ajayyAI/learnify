/**
 * Interface for payment webhook payload entities
 * Provides type safety for webhook payload processing
 */

/**
 * Common entity structure in webhook payloads
 */
export interface WebhookEntity {
  id: string;
  entity: string;
  [key: string]: unknown;
}

/**
 * Payment entity in webhook payloads
 */
export interface PaymentEntity {
  entity: {
    id: string;
    entity: string;
    amount: number;
    currency: string;
    status: string;
    order_id: string;
    invoice_id: string | null;
    international: boolean;
    method: string;
    amount_refunded: number;
    amount_transferred?: number;
    refund_status: string | null;
    captured: boolean;
    description: string | null;
    card_id: string | null;
    bank: string | null;
    wallet: string | null;
    vpa: string | null;
    email: string;
    contact: string;
    notes: Record<string, string> | Array<{ key: string; value: string }>;
    fee: number | null;
    tax: number | null;
    error_code: string | null;
    error_description: string | null;
    error_source: string | null;
    error_step: string | null;
    error_reason: string | null;
    acquirer_data: {
      bank_transaction_id: string | null;
    };
    created_at: number;
    base_amount?: number;
    [key: string]: unknown;
  };
}

/**
 * Order entity in webhook payloads
 */
export interface OrderEntity {
  entity: {
    id: string;
    entity: string;
    amount: number;
    amount_paid: number;
    amount_due: number;
    currency: string;
    receipt: string | null;
    offer_id: string | null;
    status: string;
    attempts: number;
    notes: Record<string, string> | Array<{ key: string; value: string }>;
    created_at: number;
    [key: string]: unknown;
  };
}

/**
 * Refund entity in webhook payloads
 */
export interface RefundEntity {
  entity: {
    id: string;
    entity: string;
    amount: number;
    currency: string;
    payment_id: string;
    notes: Record<string, string> | Array<{ key: string; value: string }>;
    receipt: string | null;
    acquirer_data: {
      arn: string | null;
    };
    created_at: number;
    batch_id: string | null;
    status: string;
    speed_processed: string;
    speed_requested: string;
    [key: string]: unknown;
  };
}

/**
 * Complete webhook payload structure
 */
export interface WebhookPayload {
  entity: string;
  account_id: string;
  event: string;
  contains: string[];
  payload: {
    payment?: PaymentEntity;
    order?: OrderEntity;
    refund?: RefundEntity;
    [key: string]: unknown;
  };
  created_at: number;
  event_id?: string;
  [key: string]: unknown;
}
