import { randomUUID } from 'node:crypto';
import { AppConfigService } from '@/core/config/config.service';
import { Injectable, Logger } from '@nestjs/common';
import Razorpay from 'razorpay';
import {
  validatePaymentVerification,
  validateWebhookSignature,
} from 'razorpay/dist/utils/razorpay-utils';
import {
  CreateOrderParams,
  PaymentDetails,
  PaymentOrder,
  PaymentProvider,
  RefundDetails,
  VerifySignatureParams,
} from '../interfaces';

/**
 * Razorpay payment provider implementation
 * Handles all direct interactions with Razorpay API
 */
@Injectable()
export class RazorpayProvider implements PaymentProvider {
  private readonly logger = new Logger(RazorpayProvider.name);
  private readonly razorpay: Razorpay;
  private readonly webhookSecret: string;
  private readonly keyId: string;
  private readonly keySecret: string;

  constructor(private readonly configService: AppConfigService) {
    this.keyId = this.configService.get('RAZORPAY_KEY_ID');
    this.keySecret = this.configService.get('RAZORPAY_KEY_SECRET');

    if (!(this.keyId && this.keySecret)) {
      this.logger.error('Razorpay credentials not properly configured');
      throw new Error('Razorpay API credentials are missing');
    }

    // Initialize Razorpay with API credentials
    this.razorpay = new Razorpay({
      key_id: this.keyId,
      key_secret: this.keySecret,
    });

    this.webhookSecret =
      this.configService.get('RAZORPAY_WEBHOOK_SECRET') || '';
    if (!this.webhookSecret) {
      this.logger.warn(
        'Razorpay webhook secret not configured - webhook signature validation will fail',
      );
    }
  }

  /**
   * Create a new payment order in Razorpay
   * @param params Order creation parameters
   * @returns The created Razorpay order
   */
  async createOrder(params: CreateOrderParams): Promise<PaymentOrder> {
    this.logger.log(`Creating Razorpay order for amount ${params.amount}`);

    try {
      // Convert to paise for Razorpay (smallest currency unit in INR)
      const amountInPaise = this.convertToPaise(params.amount);

      // Validate amount
      if (amountInPaise <= 0) {
        throw new Error(`Invalid payment amount: ${params.amount}`);
      }

      const orderOptions = {
        amount: amountInPaise,
        currency: params.currency || 'INR',
        receipt: params.receiptId || `receipt_${randomUUID().split('-')[0]}`,
        notes: params.notes || {},
      };

      const order = await this.razorpay.orders.create(orderOptions);

      this.logger.debug(`Razorpay order created: ${order.id}`);

      // Map to our standardized interface
      return {
        id: order.id,
        amount: Number(order.amount) / 100, // Convert paise back to rupees
        currency: order.currency,
        status: order.status,
        receipt: order.receipt,
        notes: this.convertNotesToStringRecord(order.notes),
        createdAt: order.created_at,
      };
    } catch (error) {
      this.logger.error(
        `Failed to create Razorpay order: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }

  /**
   * Fetch an existing order from Razorpay
   * @param orderId Razorpay order ID
   * @returns Order details
   */
  async fetchOrder(orderId: string): Promise<PaymentOrder> {
    try {
      this.logger.log(`Fetching Razorpay order: ${orderId}`);
      const order = await this.razorpay.orders.fetch(orderId);

      return {
        id: order.id,
        amount: Number(order.amount) / 100, // Convert paise back to rupees
        currency: order.currency,
        status: order.status,
        receipt: order.receipt,
        notes: this.convertNotesToStringRecord(order.notes),
        createdAt: order.created_at,
      };
    } catch (error) {
      this.logger.error(
        `Failed to fetch Razorpay order ${orderId}: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }

  /**
   * Verify a Razorpay payment signature
   * @param params Payment verification parameters
   * @returns Boolean indicating if signature is valid
   */
  verifyPaymentSignature(params: VerifySignatureParams): boolean {
    if (!(params.orderId && params.paymentId && params.signature)) {
      this.logger.warn(
        'Payment verification failed: Missing required parameters',
      );
      return false;
    }

    try {
      const isValid = validatePaymentVerification(
        {
          order_id: params.orderId,
          payment_id: params.paymentId,
        },
        params.signature,
        this.keySecret,
      );

      if (!isValid) {
        this.logger.warn(
          `Payment signature verification failed for payment ${params.paymentId}, order ${params.orderId}`,
        );
      }

      return isValid;
    } catch (error) {
      this.logger.error(
        `Error verifying payment signature: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error.stack : undefined,
      );
      return false;
    }
  }

  /**
   * Verify webhook signature from Razorpay
   * @param body Raw webhook body as string
   * @param signature X-Razorpay-Signature header
   * @returns Boolean indicating if webhook is authentic
   */
  verifyWebhookSignature(body: string, signature: string): boolean {
    if (!this.webhookSecret) {
      this.logger.error(
        'Cannot verify webhook: RAZORPAY_WEBHOOK_SECRET not configured',
      );
      return false;
    }

    if (!signature) {
      this.logger.warn('Missing webhook signature');
      return false;
    }

    try {
      const isValid = validateWebhookSignature(
        body,
        signature,
        this.webhookSecret,
      );

      if (!isValid) {
        this.logger.warn('Invalid webhook signature');
      }

      return isValid;
    } catch (error) {
      this.logger.error(
        `Error verifying webhook signature: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error.stack : undefined,
      );
      return false;
    }
  }

  /**
   * Fetch payment details from Razorpay
   * @param paymentId Razorpay payment ID
   * @returns Payment details
   */
  async fetchPayment(paymentId: string): Promise<PaymentDetails> {
    try {
      this.logger.log(`Fetching Razorpay payment: ${paymentId}`);
      const payment = await this.razorpay.payments.fetch(paymentId);

      // Map to our standardized interface
      return {
        id: payment.id,
        orderId: payment.order_id,
        amount: Number(payment.amount) / 100, // Convert paise back to rupees
        currency: payment.currency,
        status: payment.status,
        method: payment.method,
        email: payment.email,
        contact: String(payment.contact),
        createdAt: payment.created_at,
        notes: this.convertNotesToStringRecord(payment.notes || {}),
      };
    } catch (error) {
      this.logger.error(
        `Failed to fetch Razorpay payment ${paymentId}: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }

  /**
   * Issue a refund for a payment
   * @param paymentId Razorpay payment ID
   * @param amount Amount to refund in INR (will be converted to paise)
   * @param notes Optional notes for the refund
   * @returns Refund details
   */
  async refundPayment(
    paymentId: string,
    amount?: number,
    notes?: Record<string, string>,
  ): Promise<RefundDetails> {
    try {
      this.logger.log(
        `Initiating refund for payment ${paymentId}${
          amount ? ` for amount ${amount}` : ' (full amount)'
        }`,
      );

      const refundOptions: Record<string, unknown> = {};

      // If amount is specified, convert to paise
      if (amount !== undefined) {
        refundOptions.amount = this.convertToPaise(amount);
      }

      // Add notes if provided
      if (notes) {
        refundOptions.notes = notes;
      }

      // Idempotency key for refunds to prevent duplicate processing
      const idempotencyKey = `refund_${paymentId}_${Date.now()}`;
      refundOptions.headers = {
        'X-Idempotency-Key': idempotencyKey,
      };

      const razorpayRefund = await this.razorpay.payments.refund(
        paymentId,
        refundOptions,
      );

      // Return properly typed refund object
      return {
        id: razorpayRefund.id,
        paymentId: razorpayRefund.payment_id,
        amount: Number(razorpayRefund.amount) / 100, // Convert paise back to rupees
        currency: razorpayRefund.currency,
        status: razorpayRefund.status,
        notes: razorpayRefund.notes
          ? this.convertNotesToStringRecord(razorpayRefund.notes)
          : {},
        createdAt: razorpayRefund.created_at,
      };
    } catch (error) {
      this.logger.error(
        `Failed to process refund for payment ${paymentId}: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }

  /**
   * Fetch all refunds for a payment
   * @param paymentId Payment ID
   * @returns List of refunds
   */
  async getPaymentRefunds(paymentId: string): Promise<RefundDetails[]> {
    try {
      this.logger.log(`Fetching refunds for payment ${paymentId}`);
      const refunds =
        await this.razorpay.payments.fetchMultipleRefund(paymentId);

      // Map and return typed refunds
      return (refunds?.items || []).map((refund) => ({
        id: refund.id,
        paymentId: refund.payment_id,
        amount: Number(refund.amount) / 100, // Convert paise back to rupees
        currency: refund.currency,
        status: refund.status,
        notes: refund.notes
          ? this.convertNotesToStringRecord(refund.notes)
          : {},
        createdAt: refund.created_at,
      }));
    } catch (error) {
      this.logger.error(
        `Failed to fetch refunds for payment ${paymentId}: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }

  /**
   * Convert amount in INR to paise (1 INR = 100 paise)
   * @param amount Amount in INR (decimal)
   * @returns Amount in paise (integer)
   * @private
   */
  private convertToPaise(amount: string | number): number {
    // Convert string to number if needed
    const numericAmount =
      typeof amount === 'string' ? Number.parseFloat(amount) : amount;
    // Multiply by 100 and round to ensure whole paise
    return Math.round(numericAmount * 100);
  }

  /**
   * Convert Razorpay notes object to a string record
   * @param notes Razorpay notes object (can be IMap, Record, or undefined)
   * @returns Record with string values (empty object if notes is undefined or null)
   * @private
   */
  private convertNotesToStringRecord(notes?: unknown): Record<string, string> {
    const result: Record<string, string> = {};
    if (!notes || typeof notes !== 'object') return result;

    // Handle Razorpay's IMap type (duck typing)
    if ('forEach' in notes && typeof notes.forEach === 'function') {
      try {
        // Type assertion for IMap-like objects
        const mapLike = notes as {
          forEach: (cb: (value: unknown, key: string) => void) => void;
        };
        mapLike.forEach((value, key) => {
          if (typeof key === 'string') {
            result[key] = String(value);
          }
        });
      } catch (error) {
        this.logger.warn(
          'Failed to process notes as IMap',
          error instanceof Error ? error.message : 'Unknown error',
        );
      }
    }

    // Handle regular objects
    try {
      for (const [key, value] of Object.entries(notes)) {
        result[key] = String(value);
      }
    } catch (error) {
      this.logger.warn(
        'Failed to process notes as object',
        error instanceof Error ? error.message : 'Unknown error',
      );
    }

    return result;
  }
}
