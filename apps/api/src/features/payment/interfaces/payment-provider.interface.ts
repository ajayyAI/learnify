/**
 * Interface for payment provider implementations
 * Enables support for multiple payment gateways with consistent interface
 */
export interface PaymentProvider {
  /**
   * Create a payment order
   * @param params Order creation parameters
   * @returns Created order details
   */
  createOrder(params: CreateOrderParams): Promise<PaymentOrder>;

  /**
   * Verify payment signature
   * @param params Verification parameters
   * @returns Whether signature is valid
   */
  verifyPaymentSignature(params: VerifySignatureParams): boolean;

  /**
   * Verify webhook signature
   * @param body Raw webhook body
   * @param signature Signature from headers
   * @returns Whether signature is valid
   */
  verifyWebhookSignature(body: string, signature: string): boolean;

  /**
   * Fetch payment details
   * @param paymentId Provider payment ID
   * @returns Payment details
   */
  fetchPayment(paymentId: string): Promise<PaymentDetails>;

  /**
   * Fetch order details
   * @param orderId Provider order ID
   * @returns Order details
   */
  fetchOrder(orderId: string): Promise<PaymentOrder>;

  /**
   * Process a refund
   * @param paymentId Provider payment ID
   * @param amount Amount to refund (optional for full refund)
   * @param notes Additional notes for refund
   * @returns Refund details
   */
  refundPayment(
    paymentId: string,
    amount?: number,
    notes?: Record<string, string>,
  ): Promise<RefundDetails>;

  /**
   * Get all refunds for a payment
   * @param paymentId Provider payment ID
   * @returns List of refunds
   */
  getPaymentRefunds(paymentId: string): Promise<RefundDetails[]>;
}

/**
 * Parameters for creating an order
 */
export interface CreateOrderParams {
  amount: number;
  currency?: string;
  receiptId?: string;
  notes?: Record<string, string>;
  metadata?: Record<string, unknown>;
}

/**
 * Parameters for verifying payment signature
 */
export interface VerifySignatureParams {
  orderId: string;
  paymentId: string;
  signature: string;
}

/**
 * Standard payment order interface
 */
export interface PaymentOrder {
  id: string;
  amount: number;
  currency: string;
  status: string;
  receipt?: string;
  notes?: Record<string, string>;
  createdAt: number | string;
  metadata?: Record<string, unknown>;
}

/**
 * Standard payment details interface
 */
export interface PaymentDetails {
  id: string;
  orderId: string;
  amount: number;
  currency: string;
  status: string;
  method?: string;
  email?: string;
  contact?: string;
  createdAt: number | string;
  capturedAt?: number | string;
  notes?: Record<string, string>;
  metadata?: Record<string, unknown>;
}

/**
 * Standard refund details interface
 */
export interface RefundDetails {
  id: string;
  paymentId: string;
  amount: number;
  currency: string;
  status: string;
  notes?: Record<string, string>;
  createdAt: number | string;
  metadata?: Record<string, unknown>;
}
