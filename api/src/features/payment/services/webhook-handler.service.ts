import { WebhookEventService } from '@/features/cron-webhook/services/webhook-event.service';
import { Injectable, Logger } from '@nestjs/common';
import {
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import {
  PaymentProvider as PaymentProviderEnum,
  WebhookProcessingStatus,
} from '@prisma/client';
import { RazorpayWebhookEvent } from '../constants';
import { WebhookPayloadDto } from '../dto';
import { PaymentEntity, PaymentProvider, RefundEntity } from '../interfaces';
import { RazorpayProvider } from '../providers/razorpay.provider';
import { PaymentLifecycleService } from './payment-lifecycle.service';
import { RefundService } from './refund.service';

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
    private readonly webhookEventService: WebhookEventService,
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
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity : <explanation>
  async processWebhook(
    signature: string,
    rawBody: string,
    provider: PaymentProviderEnum = PaymentProviderEnum.RAZORPAY,
  ): Promise<{ message: string }> {
    this.logger.log(`Processing webhook from ${provider}`);

    try {
      // Validate provider and signature
      this.validateProviderAndSignature(provider, rawBody, signature);

      // Parse and validate webhook data
      const webhookData = new WebhookPayloadDto(JSON.parse(rawBody));

      // Get event ID and check for duplicate processing
      const eventId = webhookData.getEventId();
      const eventType = webhookData.event;

      this.logger.log(`Webhook event: ${eventType}, ID: ${eventId}`);

      // Check if this event has already been processed
      const processingStatus = await this.checkEventProcessingStatus(
        eventId,
        eventType,
      );

      if (processingStatus === 'already-processed') {
        this.logger.log(`Webhook already processed: ${eventId}`);
        return { message: 'Webhook already processed' };
      }

      // Create webhook event record if it doesn't exist
      await this.webhookEventService.createOrGetEvent(
        eventId,
        eventType,
        webhookData,
      );

      // Process the webhook based on provider
      if (provider === PaymentProviderEnum.RAZORPAY) {
        await this.processRazorpayWebhook(webhookData);
      } else {
        throw new BadRequestException(
          `Unsupported payment provider: ${provider}`,
        );
      }

      // Mark webhook as processed in the database
      await this.webhookEventService.markAsProcessed(eventId);

      return {
        message: `Webhook processed: ${webhookData.event}`,
      };
    } catch (error) {
      this.logger.error(
        `Error processing webhook: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error.stack : undefined,
      );

      // If we have an event ID, try to mark it as failed
      if (rawBody) {
        try {
          const webhookData = new WebhookPayloadDto(JSON.parse(rawBody));
          const eventId = webhookData.getEventId();
          const eventType = webhookData.event;

          // First, ensure the webhook event exists in the database
          const existingEvent =
            await this.webhookEventService.findById(eventId);

          if (!existingEvent) {
            await this.webhookEventService.createOrGetEvent(
              eventId,
              eventType,
              JSON.parse(rawBody),
            );
          }

          // Now mark it as failed
          await this.webhookEventService.markAsFailed(
            eventId,
            error instanceof Error ? error.message : 'Unknown error',
          );
        } catch (parseError) {
          this.logger.error(
            `Failed to parse webhook data for failure tracking: ${
              parseError instanceof Error ? parseError.message : 'Unknown error'
            }`,
          );
        }
      }

      // Rethrow as BadRequest or InternalServerError based on error type
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException(
        `Failed to process webhook: ${error instanceof Error ? error.message : 'Unknown error'}`,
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
      throw new BadRequestException(
        `Unsupported payment provider: ${provider}`,
      );
    }

    // Verify webhook signature
    const isValid = providerImpl.verifyWebhookSignature(rawBody, signature);
    if (!isValid) {
      this.logger.warn(`Invalid webhook signature from ${provider}`);
      throw new BadRequestException('Invalid webhook signature');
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
    _eventType: string,
  ): Promise<'new' | 'retry' | 'already-processed'> {
    // Check if this event has already been processed
    const existingEvent = await this.webhookEventService.findById(eventId);

    if (!existingEvent) {
      return 'new';
    }

    // If the event exists and has been processed, skip processing
    if (existingEvent.status === WebhookProcessingStatus.PROCESSED) {
      return 'already-processed';
    }

    // If the event exists but hasn't been processed yet, retry processing
    return 'retry';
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
      case RazorpayWebhookEvent.PAYMENT_CAPTURED:
        await this.handlePaymentCaptured(payload, eventId);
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
   * Handle payment captured webhooks
   * @param payload Webhook payload
   * @param eventId Webhook event ID
   */
  private async handlePaymentCaptured(
    payload: Record<string, unknown>,
    eventId: string,
  ): Promise<void> {
    // Razorpay webhooks have a nested structure with payment in the payload
    const paymentData = payload.payload
      ? (payload.payload as Record<string, unknown>).payment
      : null;

    if (!paymentData || typeof paymentData !== 'object') {
      this.logger.warn('Payment captured webhook with missing payment data');
      throw new BadRequestException('Missing payment data in webhook payload');
    }

    try {
      const payment = paymentData as PaymentEntity;

      if (!payment.entity || typeof payment.entity !== 'object') {
        throw new BadRequestException('Invalid payment entity structure');
      }

      const paymentEntity = payment.entity;
      const orderId = paymentEntity.order_id;
      const paymentId = paymentEntity.id;

      if (!(orderId && paymentId)) {
        throw new BadRequestException(
          'Missing order_id or payment_id in webhook payload',
        );
      }

      // Process the payment captured event
      await this.paymentLifecycleService.processPaymentCaptured(
        orderId,
        paymentId,
        eventId,
      );

      this.logger.log(
        `Successfully processed payment captured webhook for order ${orderId}, payment ${paymentId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to process payment captured webhook: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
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
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: no
  private async handlePaymentFailure(
    payload: Record<string, unknown>,
    eventId: string,
  ): Promise<void> {
    // Razorpay webhooks have a nested structure with payment in the payload
    const paymentData = payload.payload
      ? (payload.payload as Record<string, unknown>).payment
      : null;

    if (!paymentData || typeof paymentData !== 'object') {
      this.logger.warn('Payment failed webhook with missing payment data');
      throw new BadRequestException('Missing payment data in webhook payload');
    }

    try {
      const payment = paymentData as PaymentEntity;

      if (!payment.entity || typeof payment.entity !== 'object') {
        throw new BadRequestException('Invalid payment entity structure');
      }

      const paymentEntity = payment.entity;
      const orderId = paymentEntity.order_id;
      const paymentId = paymentEntity.id;

      if (!(orderId && paymentId)) {
        throw new BadRequestException(
          'Missing order_id or payment_id in webhook payload',
        );
      }

      // Extract failure details
      const failureDetails: Record<string, string | undefined> = {
        errorCode: paymentEntity.error_code ?? undefined,
        errorDescription: paymentEntity.error_description ?? undefined,
        errorSource: paymentEntity.error_source ?? undefined,
        errorStep: paymentEntity.error_step ?? undefined,
        errorReason: paymentEntity.error_reason ?? undefined,
      };

      // Process the payment failed event
      await this.paymentLifecycleService.processPaymentFailed(
        orderId,
        paymentId,
        eventId,
        failureDetails,
      );

      this.logger.log(
        `Successfully processed payment failed webhook for order ${orderId}, payment ${paymentId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to process payment failed webhook: ${
          error instanceof Error ? error.message : 'Unknown error'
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
    // Razorpay webhooks have a nested structure with refund and payment in the payload
    const payloadData = payload.payload as Record<string, unknown> | undefined;
    if (!payloadData) {
      this.logger.warn('Refund processed webhook with missing payload data');
      throw new BadRequestException('Missing payload data in webhook');
    }

    const refundData = payloadData.refund;
    const paymentData = payloadData.payment;

    if (
      !(refundData && paymentData) ||
      typeof refundData !== 'object' ||
      typeof paymentData !== 'object'
    ) {
      throw new BadRequestException('Invalid refund or payment data structure');
    }

    try {
      const refund = refundData as RefundEntity;
      const payment = paymentData as PaymentEntity;

      if (
        !(refund.entity && payment.entity) ||
        typeof refund.entity !== 'object' ||
        typeof payment.entity !== 'object'
      ) {
        throw new BadRequestException(
          'Invalid refund or payment entity structure',
        );
      }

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
          error instanceof Error ? error.message : 'Unknown error'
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
    // Razorpay webhooks have a nested structure with refund and payment in the payload
    const payloadData = payload.payload as Record<string, unknown> | undefined;
    if (!payloadData) {
      this.logger.warn('Refund failed webhook with missing payload data');
      throw new BadRequestException('Missing payload data in webhook');
    }

    const refundData = payloadData.refund;
    const paymentData = payloadData.payment;

    if (
      !(refundData && paymentData) ||
      typeof refundData !== 'object' ||
      typeof paymentData !== 'object'
    ) {
      throw new BadRequestException('Invalid refund or payment data structure');
    }

    try {
      const refund = refundData as RefundEntity;
      const payment = paymentData as PaymentEntity;

      if (
        !(refund.entity && payment.entity) ||
        typeof refund.entity !== 'object' ||
        typeof payment.entity !== 'object'
      ) {
        throw new BadRequestException(
          'Invalid refund or payment entity structure',
        );
      }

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
          error instanceof Error ? error.message : 'Unknown error'
        }`,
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
    // Razorpay webhooks have a nested structure with refund and payment in the payload
    const payloadData = payload.payload as Record<string, unknown> | undefined;
    if (!payloadData) {
      this.logger.warn('Refund created webhook with missing payload data');
      throw new BadRequestException('Missing payload data in webhook');
    }

    const refundData = payloadData.refund;
    const paymentData = payloadData.payment;

    if (
      !(refundData && paymentData) ||
      typeof refundData !== 'object' ||
      typeof paymentData !== 'object'
    ) {
      throw new BadRequestException('Invalid refund or payment data structure');
    }

    try {
      const refund = refundData as RefundEntity;
      const payment = paymentData as PaymentEntity;

      if (
        !(refund.entity && payment.entity) ||
        typeof refund.entity !== 'object' ||
        typeof payment.entity !== 'object'
      ) {
        throw new BadRequestException(
          'Invalid refund or payment entity structure',
        );
      }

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
          error instanceof Error ? error.message : 'Unknown error'
        }`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }
}
