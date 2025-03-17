/**
 * Parameters for creating a Razorpay order
 */
export interface CreateOrderParams {
  /** Amount in INR (will be converted to paise) */
  amount: string | number;
  /** Currency code (defaults to INR) */
  currency?: string;
  /** Optional receipt ID for your reference */
  receiptId?: string;
  /** Optional notes to attach to the order */
  notes?: Record<string, string>;
}

/**
 * Parameters for verifying a Razorpay payment
 */
export interface VerifyPaymentParams {
  /** Razorpay Order ID */
  orderId: string;
  /** Razorpay Payment ID */
  paymentId: string;
  /** Razorpay Payment Signature */
  signature: string;
}

/**
 * Razorpay Order object as returned from the API
 */
export interface RazorpayOrder {
  /** Razorpay Order ID */
  id: string;
  /** Order entity type */
  entity: string;
  /** Amount in smallest currency unit (paise for INR) */
  amount: number;
  /** Amount paid in smallest currency unit */
  amount_paid: number;
  /** Amount due in smallest currency unit */
  amount_due: number;
  /** Currency code (e.g., INR) */
  currency: string;
  /** Receipt ID you provided */
  receipt: string;
  /** Order status */
  status: "created" | "attempted" | "paid";
  /** Number of payment attempts */
  attempts: number;
  /** Order notes */
  notes: Record<string, string>;
  /** Order creation timestamp */
  created_at: number;
}

/**
 * Razorpay Payment object as returned from the API
 */
export interface RazorpayPayment {
  /** Razorpay Payment ID */
  id: string;
  /** Payment entity type */
  entity: string;
  /** Amount in smallest currency unit (paise for INR) */
  amount: number;
  /** Currency code (e.g., INR) */
  currency: string;
  /** Payment status */
  status: "created" | "authorized" | "captured" | "refunded" | "failed";
  /** Razorpay Order ID */
  order_id: string;
  /** Invoice ID if applicable */
  invoice_id: string | null;
  /** If this is an international payment */
  international: boolean;
  /** Payment method (e.g., card, netbanking) */
  method: string;
  /** Amount refunded in smallest currency unit */
  amount_refunded: number;
  /** Refund status if applicable */
  refund_status: string | null;
  /** If payment has been captured */
  captured: boolean;
  /** Payment description */
  description: string | null;
  /** Card ID if paid by card */
  card_id: string | null;
  /** Bank name if paid by netbanking */
  bank: string | null;
  /** Wallet name if paid by wallet */
  wallet: string | null;
  /** VPA if paid by UPI */
  vpa: string | null;
  /** Customer email */
  email: string;
  /** Customer contact number */
  contact: string;
  /** Razorpay fee amount */
  fee: number;
  /** Tax amount on fee */
  tax: number;
  /** Error code if payment failed */
  error_code: string | null;
  /** Error description if payment failed */
  error_description: string | null;
  /** Error source if payment failed */
  error_source: string | null;
  /** Error step if payment failed */
  error_step: string | null;
  /** Error reason if payment failed */
  error_reason: string | null;
  /** Payment creation timestamp */
  created_at: number;
}

/**
 * Razorpay Refund object as returned from the API
 */
export interface RazorpayRefund {
  /** Refund ID */
  id: string;
  /** Payment ID associated with this refund */
  payment_id: string;
  /** Entity type ('refund') */
  entity: string;
  /** Refund amount in smallest currency unit (paise for INR) */
  amount: number;
  /** Currency code (e.g., INR) */
  currency: string;
  /** Refund status */
  status: "processed" | "pending" | "failed";
  /** Speed at which the refund was processed */
  speed_processed: string;
  /** Speed requested for the refund */
  speed_requested: string;
  /** Additional notes associated with the refund */
  notes: Record<string, string>;
  /** Receipt number of the refund */
  receipt?: string | null;
  /** Batch ID for the refund */
  batch_id?: string | null;
  /** Timestamp of when the refund was created */
  created_at: number;
}
/**
 * Razorpay webhook event types
 */
export enum RazorpayWebhookEventType {
  PAYMENT_AUTHORIZED = "payment.authorized",
  PAYMENT_CAPTURED = "payment.captured",
  PAYMENT_FAILED = "payment.failed",
  REFUND_CREATED = "refund.created",
  REFUND_PROCESSED = "refund.processed",
  REFUND_FAILED = "refund.failed",
  ORDER_PAID = "order.paid",
}
/**
 * Razorpay webhook payload structure
 */
export interface RazorpayWebhookPayload {
  /** Event type */
  event: RazorpayWebhookEventType;
  /** Payload content depends on the event type */
  payload: {
    /** The payment object */
    payment?: RazorpayPayment;
    /** The order object */
    order?: RazorpayOrder;
    /** The refund object if applicable */
    refund?: RazorpayRefund;
  };
  /** Timestamp of when the webhook was created */
  created_at: number;
}
