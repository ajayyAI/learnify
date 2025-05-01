import { randomUUID } from "node:crypto";
import { AppConfigService } from "@/core/config/config.service";
import { Injectable, Logger } from "@nestjs/common";
import Razorpay from "razorpay";
import {
  validatePaymentVerification,
  validateWebhookSignature,
} from "razorpay/dist/utils/razorpay-utils";
import {
  CreateOrderParams,
  RazorpayOrder,
  RazorpayPayment,
  RazorpayRefund,
  VerifyPaymentParams,
} from "../types/razorpay.types";

/**
 * Service for interacting with Razorpay payment gateway
 */
@Injectable()
export class RazorpayService {
  private readonly logger = new Logger(RazorpayService.name);
  private readonly razorpay: Razorpay;
  private readonly webhookSecret: string;
  private readonly keyId: string;
  private readonly keySecret: string;

  constructor(private readonly configService: AppConfigService) {
    this.keyId = this.configService.get("RAZORPAY_KEY_ID");
    this.keySecret = this.configService.get("RAZORPAY_KEY_SECRET");

    if (!(this.keyId && this.keySecret)) {
      this.logger.error("Razorpay credentials not properly configured");
      throw new Error("Razorpay API credentials are missing");
    }

    // Initialize Razorpay with API credentials
    this.razorpay = new Razorpay({
      key_id: this.keyId,
      key_secret: this.keySecret,
    });

    this.webhookSecret =
      this.configService.get("RAZORPAY_WEBHOOK_SECRET") || "";
    if (!this.webhookSecret) {
      this.logger.warn(
        "Razorpay webhook secret not configured - webhook signature validation will fail",
      );
    }
  }

  /**
   * Create a new payment order in Razorpay
   * @param params Order creation parameters
   * @returns The created Razorpay order
   */
  async createOrder(params: CreateOrderParams): Promise<RazorpayOrder> {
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
        currency: params.currency || "INR",
        receipt: params.receiptId || `receipt_${randomUUID().split("-")[0]}`,
        notes: params.notes || {},
      };

      const order = await this.razorpay.orders.create(orderOptions);

      this.logger.debug(`Razorpay order created: ${order.id}`);

      // Map to our type
      return {
        id: order.id,
        entity: order.entity,
        amount: Number(order.amount),
        amount_paid: Number(order.amount_paid),
        amount_due: Number(order.amount_due),
        currency: order.currency,
        receipt: order.receipt,
        status: order.status,
        attempts: order.attempts,
        notes: this.convertNotesToStringRecord(order.notes),
        created_at: order.created_at,
      };
    } catch (error) {
      this.logger.error(
        `Failed to create Razorpay order: ${error instanceof Error ? error.message : "Unknown error"}`,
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
  verifyPaymentSignature(params: VerifyPaymentParams): boolean {
    if (!(params.orderId && params.paymentId && params.signature)) {
      this.logger.warn(
        "Payment verification failed: Missing required parameters",
      );
      return false;
    }

    try {
      const isValid = validatePaymentVerification(
        {
          payment_id: params.paymentId,
          order_id: params.orderId,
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
        `Payment signature verification failed: ${error instanceof Error ? error.message : "Unknown error"}`,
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
        "Webhook verification failed: Webhook secret not configured",
      );
      return false;
    }

    if (!(body && signature)) {
      this.logger.warn(
        "Webhook verification failed: Missing body or signature",
      );
      return false;
    }

    try {
      const isValid = validateWebhookSignature(
        body,
        signature,
        this.webhookSecret,
      );

      if (!isValid) {
        this.logger.warn(
          `Webhook signature verification failed for signature: ${signature.substring(0, 10)}...`,
        );
      }

      return isValid;
    } catch (error) {
      this.logger.error(
        `Webhook signature verification failed: ${error instanceof Error ? error.message : "Unknown error"}`,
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
  async fetchPayment(paymentId: string): Promise<RazorpayPayment> {
    if (!paymentId) {
      throw new Error("Payment ID is required");
    }

    try {
      this.logger.log(`Fetching payment details for payment ID: ${paymentId}`);
      const payment = await this.razorpay.payments.fetch(paymentId);

      // Map to our RazorpayPayment interface
      return {
        id: payment.id,
        entity: payment.entity,
        amount: Number(payment.amount),
        currency: payment.currency,
        status: payment.status,
        order_id: payment.order_id,
        invoice_id: payment.invoice_id,
        international: Boolean(payment.international),
        method: payment.method,
        amount_refunded: Number(payment.amount_refunded || 0),
        refund_status: payment.refund_status,
        captured: Boolean(payment.captured),
        description: payment.description,
        card_id: payment.card_id,
        bank: payment.bank,
        wallet: payment.wallet,
        vpa: payment.vpa,
        email: payment.email || "",
        contact: String(payment.contact || ""),
        fee: Number(payment.fee || 0),
        tax: Number(payment.tax || 0),
        error_code: payment.error_code,
        error_description: payment.error_description,
        error_source: payment.error_source,
        error_step: payment.error_step,
        error_reason: payment.error_reason,
        created_at: payment.created_at,
      };
    } catch (error) {
      this.logger.error(
        `Failed to fetch payment ${paymentId}: ${error instanceof Error ? error.message : "Unknown error"}`,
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
  ): Promise<RazorpayRefund> {
    try {
      this.logger.log(
        `Initiating refund for payment ${paymentId}${
          amount ? ` for amount ${amount}` : " (full amount)"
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
        "X-Idempotency-Key": idempotencyKey,
      };

      const razorpayRefund = await this.razorpay.payments.refund(
        paymentId,
        refundOptions,
      );

      // Return properly typed refund object
      return {
        id: razorpayRefund.id,
        entity: razorpayRefund.entity,
        amount: Number(razorpayRefund.amount),
        currency: razorpayRefund.currency,
        payment_id: razorpayRefund.payment_id,
        notes: razorpayRefund.notes
          ? this.convertNotesToStringRecord(razorpayRefund.notes)
          : {},
        receipt: razorpayRefund.receipt,
        created_at: razorpayRefund.created_at,
        batch_id: razorpayRefund.batch_id,
        status: razorpayRefund.status,
        speed_processed: razorpayRefund.speed_processed,
        speed_requested: razorpayRefund.speed_requested,
      };
    } catch (error) {
      this.logger.error(
        `Failed to process refund for payment ${paymentId}: ${error instanceof Error ? error.message : "Unknown error"}`,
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
  async getPaymentRefunds(paymentId: string): Promise<RazorpayRefund[]> {
    try {
      this.logger.log(`Fetching refunds for payment ${paymentId}`);
      const refunds =
        await this.razorpay.payments.fetchMultipleRefund(paymentId);

      // Map and return typed refunds
      return (refunds?.items || []).map((refund) => ({
        id: refund.id,
        entity: refund.entity,
        amount: Number(refund.amount),
        currency: refund.currency,
        payment_id: refund.payment_id,
        notes: refund.notes
          ? this.convertNotesToStringRecord(refund.notes)
          : {},
        receipt: refund.receipt,
        created_at: refund.created_at,
        batch_id: refund.batch_id,
        status: refund.status,
        speed_processed: refund.speed_processed,
        speed_requested: refund.speed_requested,
      }));
    } catch (error) {
      this.logger.error(
        `Failed to fetch refunds for payment ${paymentId}: ${error instanceof Error ? error.message : "Unknown error"}`,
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
      typeof amount === "string" ? Number.parseFloat(amount) : amount;
    // Multiply by 100 and round to ensure whole paise
    return Math.round(numericAmount * 100);
  }

  /**
   * Convert Razorpay notes object to a string record
   * @param notes Razorpay notes object
   * @returns Record with string values
   * @private
   */
  private convertNotesToStringRecord(
    notes: Record<string, unknown>,
  ): Record<string, string> {
    const result: Record<string, string> = {};
    if (!notes) return result;

    for (const [key, value] of Object.entries(notes)) {
      result[key] = String(value);
    }

    return result;
  }
}
