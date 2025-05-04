import { Injectable, Logger } from "@nestjs/common";
import {
  BadRequestException,
  InternalServerErrorException,
} from "@nestjs/common";
import { PaymentProvider as PaymentProviderEnum } from "@prisma/client";
import { RazorpayWebhookEvent, WebhookProcessingStatus } from "../constants";
import { WebhookPayloadDto } from "../dto";
import { PaymentProvider, WebhookPayload } from "../interfaces";
import { RazorpayProvider } from "../providers/razorpay.provider";
import { WebhookEventRepository } from "../repositories/webhook-event.repository";
import { PaymentLifecycleService } from "./payment-lifecycle.service";
import { RefundService } from "./refund.service";

/**
 * Service for handling payment webhooks
 * Implements best practices for webhook processing including:
 * - Signature verification
 * - Idempotency with database-backed event tracking
 * - Proper error handling and logging
 * - Structured event processing
 */
@Injectable()
export class WebhookHandlerService {
  private readonly logger = new Logger(WebhookHandlerService.name);
  private readonly providerMap: Map<PaymentProviderEnum, PaymentProvider>;

  constructor(
    private readonly paymentLifecycleService: PaymentLifecycleService,
    private readonly refundService: RefundService,
    private readonly razorpayProvider: RazorpayProvider,
    private readonly webhookEventRepository: WebhookEventRepository,
  ) {
    // Initialize provider map for extensibility
    this.providerMap = new Map();
    this.providerMap.set(PaymentProviderEnum.RAZORPAY, this.razorpayProvider);
  }

  /**
   * Process webhook events from payment providers
   * @param signature Webhook signature
   * @param rawBody Raw webhook body
   * @param provider Payment provider
   * @returns Processing result
   */
  async processWebhook(
    signature: string,
    rawBody: string,
    provider: PaymentProviderEnum = PaymentProviderEnum.RAZORPAY,
  ): Promise<{ message: string }> {
    this.logger.log(`Processing webhook from ${provider}`);

    // Validate provider and signature
    this.validateProviderAndSignature(provider, rawBody, signature);

    // Parse and validate webhook data
    const webhookData = new WebhookPayloadDto(JSON.parse(rawBody));

    // Get event ID and check for duplicate processing
    const eventId = webhookData.getEventId();
    const processingStatus = await this.checkEventProcessingStatus(
      eventId,
      webhookData.event,
    );

    if (processingStatus === "already-processed") {
      return { message: "Webhook already processed" };
    }

    // Process the webhook based on provider
    try {
      if (provider === PaymentProviderEnum.RAZORPAY) {
        await this.processRazorpayWebhook(webhookData);
      }

      // Mark webhook as processed in the database
      await this.webhookEventRepository.markAsProcessed(eventId);

      return {
        message: `Webhook processed: ${webhookData.event}`,
      };
    } catch (error) {
      this.logger.error(
        `Error processing webhook: ${error instanceof Error ? error.message : "Unknown error"}`,
        error instanceof Error ? error.stack : undefined,
      );

      // Mark webhook as failed in the database
      await this.webhookEventRepository.markAsFailed(
        eventId,
        error instanceof Error ? error.message : "Unknown error",
      );

      // Rethrow as BadRequest or InternalServerError based on error type
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException(
        `Failed to process webhook: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  }

  /**
   * Validates the provider and webhook signature
   * @param provider Payment provider
   * @param rawBody Raw webhook body
   * @param signature Webhook signature
   */
  private validateProviderAndSignature(
    provider: PaymentProviderEnum,
    rawBody: string,
    signature: string,
  ): void {
    // Get provider implementation
    const providerImpl = this.providerMap.get(provider);
    if (!providerImpl) {
      throw new BadRequestException(`Provider ${provider} not implemented`);
    }

    // Verify webhook signature
    const isValid = providerImpl.verifyWebhookSignature(rawBody, signature);
    if (!isValid) {
      this.logger.warn(`Invalid webhook signature from ${provider}`);
      throw new BadRequestException("Invalid signature");
    }
  }

  /**
   * Checks if the event has already been processed
   * @param eventId Event ID
   * @param eventType Event type
   * @returns Processing status
   */
  private async checkEventProcessingStatus(
    eventId: string,
    eventType: string,
  ): Promise<"new" | "retry" | "already-processed"> {
    // Check for duplicate event processing (database-backed)
    const existingEvent = await this.webhookEventRepository.findById(eventId);

    if (existingEvent) {
      if (existingEvent.status === WebhookProcessingStatus.PROCESSED) {
        this.logger.log(`Webhook event ${eventId} already processed`);
        return "already-processed";
      }

      if (existingEvent.status === WebhookProcessingStatus.FAILED) {
        // If the event previously failed, we'll retry processing it
        this.logger.log(`Retrying previously failed webhook event ${eventId}`);
        return "retry";
      }
    } else {
      // Store the webhook event in the database
      await this.webhookEventRepository.create({
        id: eventId,
        event: eventType,
        payload: JSON.stringify({ eventId, eventType }),
      });
    }

    return "new";
  }

  /**
   * Process Razorpay webhook events
   * @param webhookData Webhook payload
   */
  private async processRazorpayWebhook(
    webhookData: WebhookPayloadDto,
  ): Promise<void> {
    const eventType = webhookData.event;
    const payload = webhookData.payload;
    const eventId = webhookData.getEventId();

    this.logger.log(`Processing Razorpay webhook: ${eventType}`);

    // Handle different webhook event types
    switch (eventType) {
      case RazorpayWebhookEvent.PAYMENT_AUTHORIZED:
      case RazorpayWebhookEvent.PAYMENT_CAPTURED:
        await this.handlePaymentSuccess(payload, eventId);
        break;
      case RazorpayWebhookEvent.PAYMENT_FAILED:
        await this.handlePaymentFailure(payload, eventId);
        break;
      case RazorpayWebhookEvent.REFUND_CREATED:
        await this.handleRefundCreated(payload, eventId);
        break;
      case RazorpayWebhookEvent.REFUND_PROCESSED:
        await this.handleRefundProcessed(payload, eventId);
        break;
      case RazorpayWebhookEvent.REFUND_FAILED:
        await this.handleRefundFailed(payload, eventId);
        break;
      default:
        this.logger.warn(`Unhandled webhook event type: ${eventType}`);
        break;
    }
  }

  /**
   * Handle successful payment webhooks
   * @param payload Webhook payload
   * @param eventId Webhook event ID
   */
  private async handlePaymentSuccess(
    payload: Record<string, unknown>,
    eventId: string,
  ): Promise<void> {
    const payment = payload.payment as WebhookPayload["payment"];

    if (!payment) {
      this.logger.warn("Payment success webhook with missing payment data");
      throw new BadRequestException("Missing payment data in webhook payload");
    }

    try {
      // Extract order ID from payment
      const orderId = payment.entity.order_id;

      if (!orderId) {
        this.logger.warn("Payment success webhook with missing order ID");
        throw new BadRequestException("Missing order ID in webhook payload");
      }

      // Process the payment captured event
      await this.paymentLifecycleService.processPaymentCaptured(
        orderId,
        payment.entity.id,
        eventId,
      );

      this.logger.log(
        `Successfully processed payment success webhook for order ${orderId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to process payment success webhook: ${error instanceof Error ? error.message : "Unknown error"}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }

  /**
   * Handle payment failure webhooks
   * @param payload Webhook payload
   * @param eventId Webhook event ID
   */
  private async handlePaymentFailure(
    payload: Record<string, unknown>,
    eventId: string,
  ): Promise<void> {
    const payment = payload.payment as WebhookPayload["payment"];

    if (!payment) {
      this.logger.warn("Payment failed webhook with missing payment data");
      throw new BadRequestException("Missing payment data in webhook payload");
    }

    try {
      // Extract order ID from payment
      const orderId = payment.entity.order_id;

      if (!orderId) {
        this.logger.warn("Payment failed webhook with missing order ID");
        throw new BadRequestException("Missing order ID in webhook payload");
      }

      // Process the payment failed event
      await this.paymentLifecycleService.processPaymentFailed(
        orderId,
        payment.entity.id,
        eventId,
        {
          error: payment.entity.error_code,
          description: payment.entity.error_description,
          reason: payment.entity.error_reason,
          source: payment.entity.error_source,
          step: payment.entity.error_step,
        },
      );

      this.logger.log(
        `Successfully processed payment failed webhook for order ${orderId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to process payment failed webhook: ${error instanceof Error ? error.message : "Unknown error"}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }

  /**
   * Handle refund created webhooks
   * @param payload Webhook payload
   * @param eventId Webhook event ID
   */
  private async handleRefundCreated(
    payload: Record<string, unknown>,
    eventId: string,
  ): Promise<void> {
    const refund = payload.refund as WebhookPayload["refund"];
    const payment = payload.payment as WebhookPayload["payment"];

    if (!(refund && payment)) {
      this.logger.warn(
        "Refund created webhook with missing refund or payment data",
      );
      throw new BadRequestException(
        "Missing refund or payment data in webhook payload",
      );
    }

    try {
      const paymentId = payment.entity.id;
      const refundId = refund.entity.id;

      // Process the refund created event
      await this.refundService.processRefundCreated(
        paymentId,
        refundId,
        eventId,
        refund.entity,
      );

      this.logger.log(
        `Successfully processed refund created webhook for payment ${paymentId}, refund ${refundId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to process refund created webhook: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }

  /**
   * Handle refund processed webhooks
   * @param payload Webhook payload
   * @param eventId Webhook event ID
   */
  private async handleRefundProcessed(
    payload: Record<string, unknown>,
    eventId: string,
  ): Promise<void> {
    const refund = payload.refund as WebhookPayload["refund"];
    const payment = payload.payment as WebhookPayload["payment"];

    if (!(refund && payment)) {
      this.logger.warn(
        "Refund processed webhook with missing refund or payment data",
      );
      throw new BadRequestException(
        "Missing refund or payment data in webhook payload",
      );
    }

    try {
      const paymentId = payment.entity.id;
      const refundId = refund.entity.id;

      // Process the refund processed event
      await this.refundService.processRefundProcessed(
        paymentId,
        refundId,
        eventId,
        refund.entity,
      );

      this.logger.log(
        `Successfully processed refund processed webhook for payment ${paymentId}, refund ${refundId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to process refund processed webhook: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }

  /**
   * Handle refund failed webhooks
   * @param payload Webhook payload
   * @param eventId Webhook event ID
   */
  private async handleRefundFailed(
    payload: Record<string, unknown>,
    eventId: string,
  ): Promise<void> {
    const refund = payload.refund as WebhookPayload["refund"];
    const payment = payload.payment as WebhookPayload["payment"];

    if (!(refund && payment)) {
      this.logger.warn(
        "Refund failed webhook with missing refund or payment data",
      );
      throw new BadRequestException(
        "Missing refund or payment data in webhook payload",
      );
    }

    try {
      const paymentId = payment.entity.id;
      const refundId = refund.entity.id;

      // Process the refund failed event
      await this.refundService.processRefundFailed(
        paymentId,
        refundId,
        eventId,
        refund.entity,
      );

      this.logger.log(
        `Successfully processed refund failed webhook for payment ${paymentId}, refund ${refundId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to process refund failed webhook: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }
}
