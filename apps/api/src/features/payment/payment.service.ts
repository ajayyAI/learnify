import { Injectable, Logger } from "@nestjs/common";
import { Payment } from "@prisma/client";
import {
  CreatePaymentDto,
  PaymentQueryDto,
  UpdatePaymentStatusDto,
  VerifyPaymentDto,
} from "./dto";
import { PaymentManagementService } from "./services/payment-management.service";
import { PaymentOperationsService } from "./services/payment-operations.service";
import { PaymentRefundService } from "./services/payment-refund.service";
import { PaymentWebhookService } from "./services/payment-webhook.service";

/**
 * Main facade service for payment operations
 * Delegates to specialized services for specific functionality
 */
@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  constructor(
    private readonly paymentOperationsService: PaymentOperationsService,
    private readonly paymentManagementService: PaymentManagementService,
    private readonly paymentRefundService: PaymentRefundService,
    private readonly paymentWebhookService: PaymentWebhookService,
  ) {}

  /**
   * Initiate a new payment for a course purchase
   * @param userId User initiating the payment
   * @param createPaymentDto Payment details
   * @returns Payment initiation response with order details
   */
  async initiatePayment(userId: string, createPaymentDto: CreatePaymentDto) {
    this.logger.log(`Initiating payment for user ${userId}`);
    return await this.paymentOperationsService.initiatePayment(
      userId,
      createPaymentDto,
    );
  }

  /**
   * Verify a payment after Razorpay callback
   * @param verifyPaymentDto Payment verification details
   * @returns Updated payment record
   */
  async verifyPayment(verifyPaymentDto: VerifyPaymentDto): Promise<Payment> {
    this.logger.log(
      `Verifying payment with order ID: ${verifyPaymentDto.razorpayOrderId}`,
    );
    return await this.paymentOperationsService.verifyPayment(verifyPaymentDto);
  }

  /**
   * Get payments with filtering and pagination
   * @param queryDto Query parameters for filtering payments
   * @returns Paginated payment list
   */
  async getPayments(queryDto: PaymentQueryDto) {
    return await this.paymentManagementService.getPayments(queryDto);
  }

  /**
   * Get payment by ID
   * @param id Payment ID
   * @returns Payment record
   */
  async getPaymentById(id: string): Promise<Payment> {
    return await this.paymentManagementService.getPaymentById(id);
  }

  /**
   * Update payment status manually
   * @param id Payment ID
   * @param updateDto Status update details
   * @returns Updated payment record
   */
  async updatePaymentStatus(
    id: string,
    updateDto: UpdatePaymentStatusDto,
  ): Promise<Payment> {
    return await this.paymentManagementService.updatePaymentStatus(
      id,
      updateDto,
    );
  }

  /**
   * Initiate a refund for a payment
   * @param paymentId Payment ID
   * @param amount Optional amount (for partial refunds)
   * @param reason Refund reason (optional)
   * @returns Refund result
   */
  async initiateRefund(
    paymentId: string,
    amount?: number,
    reason?: string,
  ): Promise<Payment> {
    return await this.paymentRefundService.initiateRefund(
      paymentId,
      amount,
      reason,
    );
  }

  /**
   * Check if a payment is eligible for refund
   * @param paymentId Payment ID to check
   * @returns Eligibility result and reason if not eligible
   */
  async checkRefundEligibility(
    paymentId: string,
  ): Promise<{ eligible: boolean; reason?: string }> {
    return await this.paymentRefundService.checkRefundEligibility(paymentId);
  }

  /**
   * Process webhook events from Razorpay
   * @param signature X-Razorpay-Signature header
   * @param rawBody Raw request body as string
   * @returns Processing result
   */
  async processWebhook(
    signature: string,
    rawBody: string,
  ): Promise<{ success: boolean; message: string }> {
    return await this.paymentWebhookService.processWebhook(signature, rawBody);
  }
}
