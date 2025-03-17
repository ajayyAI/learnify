import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable, Logger } from "@nestjs/common";
import {
  EnrollmentStatus,
  PaymentStatus,
  PaymentType,
  Prisma,
} from "@prisma/client";
import {
  RAZORPAY_WEBHOOK_EVENTS,
  WEBHOOK_EVENT_ID_METADATA_KEY,
} from "../constants/payment-constants";
import { WebhookPayloadDto } from "../dto/webhook-payload.dto";
import { PaymentValidationHelper } from "../utils/payment-validation.helper";
import { RazorpayService } from "./razorpay.service";

/**
 * Service for handling payment webhook operations
 */
@Injectable()
export class PaymentWebhookService {
  private readonly logger = new Logger(PaymentWebhookService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly razorpayService: RazorpayService,
    private readonly paymentValidationHelper: PaymentValidationHelper,
  ) {}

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
    // Verify webhook signature
    const isValid = this.razorpayService.verifyWebhookSignature(
      rawBody,
      signature,
    );

    if (!isValid) {
      this.logger.warn("Invalid webhook signature received");
      return { success: false, message: "Invalid signature" };
    }

    // Parse webhook payload
    let webhookData: WebhookPayloadDto;
    try {
      webhookData = JSON.parse(rawBody);
    } catch (error) {
      this.logger.error(
        `Failed to parse webhook payload: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
      return { success: false, message: "Invalid webhook payload" };
    }

    // Validate webhook event timestamp
    if (
      !this.paymentValidationHelper.isWebhookEventValid(webhookData.created_at)
    ) {
      this.logger.warn(
        `Stale webhook event received, event_id: ${webhookData.event_id}`,
      );
      return { success: false, message: "Stale webhook event" };
    }

    // Check for duplicate webhook processing
    if (await this.isDuplicateWebhookEvent(webhookData.event_id)) {
      this.logger.warn(
        `Duplicate webhook event received, event_id: ${webhookData.event_id}`,
      );
      return { success: true, message: "Webhook already processed" };
    }

    // Process based on event type
    try {
      switch (webhookData.event) {
        case RAZORPAY_WEBHOOK_EVENTS.PAYMENT_CAPTURED:
          await this.handlePaymentCaptured(webhookData);
          break;
        case RAZORPAY_WEBHOOK_EVENTS.PAYMENT_FAILED:
          await this.handlePaymentFailed(webhookData);
          break;
        case RAZORPAY_WEBHOOK_EVENTS.REFUND_PROCESSED:
          await this.handleRefundProcessed(webhookData);
          break;
        default:
          this.logger.log(`Unhandled webhook event type: ${webhookData.event}`);
      }

      // Record successfully processed webhook event
      await this.recordProcessedWebhookEvent(webhookData.event_id);

      return {
        success: true,
        message: `Webhook processed: ${webhookData.event}`,
      };
    } catch (error) {
      this.logger.error(
        `Error processing webhook event ${webhookData.event}: ${error instanceof Error ? error.message : "Unknown error"}`,
        error instanceof Error ? error.stack : undefined,
      );
      return {
        success: false,
        message: `Error processing webhook: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  }

  /**
   * Handle payment.captured webhook event
   * @param webhookData Webhook payload
   */
  private async handlePaymentCaptured(
    webhookData: WebhookPayloadDto,
  ): Promise<void> {
    const razorpayPayment = webhookData.payload.payment;

    if (!razorpayPayment) {
      this.logger.warn("Payment captured webhook with no payment data");
      return;
    }

    this.logger.log(
      `Processing payment.captured event for payment ID: ${razorpayPayment.id}`,
    );

    // Find payment by order ID
    const payment = await this.prisma.payment.findFirst({
      where: {
        metadata: {
          path: ["orderId"],
          equals: razorpayPayment.order_id,
        },
      },
      include: {
        enrollment: true,
      },
    });

    if (!payment) {
      this.logger.warn(
        `Payment not found for order ID: ${razorpayPayment.order_id}`,
      );
      return;
    }

    // Verify payment hasn't already been successfully processed (idempotency check)
    if (
      payment.status === PaymentStatus.COMPLETED &&
      payment.providerPaymentId === razorpayPayment.id
    ) {
      this.logger.log(`Payment already marked as completed: ${payment.id}`);
      return;
    }

    // Create a new metadata object by copying existing values and adding payment response
    // Using JSON.stringify and parse to ensure the object can be properly serialized
    const updatedMetadata = JSON.parse(
      JSON.stringify({
        ...(payment.metadata as Record<string, unknown>),
        paymentResponse: razorpayPayment,
        webhookProcessedAt: new Date().toISOString(),
      }),
    );

    try {
      // Use transaction to ensure both payment and enrollment are updated atomically
      await this.prisma.$transaction(async (tx) => {
        // Update payment status
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: PaymentStatus.COMPLETED,
            providerPaymentId: razorpayPayment.id,
            completedAt: new Date(),
            metadata: updatedMetadata,
          },
        });

        // Update enrollment status if course purchase
        if (
          payment.paymentType === PaymentType.COURSE_PURCHASE &&
          payment.enrollmentId
        ) {
          // Only update enrollment if it's in PENDING status or CANCELED but not manually canceled
          if (
            payment.enrollment?.status === EnrollmentStatus.PENDING ||
            payment.enrollment?.status === EnrollmentStatus.CANCELED
          ) {
            await tx.enrollment.update({
              where: { id: payment.enrollmentId },
              data: {
                status: EnrollmentStatus.ACTIVE,
                lastAccessedAt: new Date(),
              },
            });

            this.logger.log(
              `Enrollment ${payment.enrollmentId} activated after successful payment`,
            );
          } else {
            this.logger.log(
              `Enrollment ${payment.enrollmentId} not updated. Current status: ${payment.enrollment?.status}`,
            );
          }
        }
      });

      this.logger.log(
        `Successfully processed payment.captured webhook for payment ${payment.id}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to process payment.captured webhook: ${error instanceof Error ? error.message : "Unknown error"}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error; // Rethrow for handling in the calling function
    }
  }

  /**
   * Handle payment.failed webhook event
   * @param webhookData Webhook payload
   */
  private async handlePaymentFailed(
    webhookData: WebhookPayloadDto,
  ): Promise<void> {
    const razorpayPayment = webhookData.payload.payment;

    if (!razorpayPayment) {
      this.logger.warn("Payment failed webhook with no payment data");
      return;
    }

    this.logger.log(
      `Processing payment.failed event for payment ID: ${razorpayPayment.id}`,
    );

    // Find payment by order ID
    const payment = await this.prisma.payment.findFirst({
      where: {
        metadata: {
          path: ["orderId"],
          equals: razorpayPayment.order_id,
        },
      },
      include: {
        enrollment: true,
      },
    });

    if (!payment) {
      this.logger.warn(
        `Payment not found for order ID: ${razorpayPayment.order_id}`,
      );
      return;
    }

    // Verify payment status hasn't already been finalized (idempotency check)
    if (
      payment.status === PaymentStatus.COMPLETED ||
      (payment.status === PaymentStatus.FAILED &&
        payment.providerPaymentId === razorpayPayment.id)
    ) {
      this.logger.log(`Payment already has final status: ${payment.status}`);
      return;
    }

    // Create a new metadata object with updated values
    // Using JSON.stringify and parse to ensure the object can be properly serialized
    const updatedMetadata = JSON.parse(
      JSON.stringify({
        ...(payment.metadata as Record<string, unknown>),
        paymentResponse: razorpayPayment,
        failureReason: razorpayPayment.error_description || "Payment failed",
        webhookProcessedAt: new Date().toISOString(),
      }),
    );

    try {
      // Use transaction to ensure both payment and enrollment are updated atomically
      await this.prisma.$transaction(async (tx) => {
        // Update payment status
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: PaymentStatus.FAILED,
            providerPaymentId: razorpayPayment.id,
            metadata: updatedMetadata,
          },
        });

        // Update enrollment status if it's in PENDING state
        if (
          payment.paymentType === PaymentType.COURSE_PURCHASE &&
          payment.enrollmentId &&
          payment.enrollment?.status === EnrollmentStatus.PENDING
        ) {
          await tx.enrollment.update({
            where: { id: payment.enrollmentId },
            data: {
              status: EnrollmentStatus.CANCELED,
            },
          });

          this.logger.log(
            `Enrollment ${payment.enrollmentId} marked as CANCELED after failed payment`,
          );
        } else {
          this.logger.log(
            `Enrollment ${payment.enrollmentId} status unchanged. Current status: ${payment.enrollment?.status}`,
          );
        }
      });

      this.logger.log(
        `Successfully processed payment.failed webhook for payment ${payment.id}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to process payment.failed webhook: ${error instanceof Error ? error.message : "Unknown error"}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error; // Rethrow for handling in the calling function
    }
  }

  /**
   * Handle refund.processed webhook event
   * @param webhookData Webhook payload
   */
  private async handleRefundProcessed(
    webhookData: WebhookPayloadDto,
  ): Promise<void> {
    const refund = webhookData.payload.refund;

    if (!refund?.payment_id) {
      this.logger.warn("Refund processed webhook with no refund data");
      return;
    }

    this.logger.log(
      `Processing refund.processed event for refund ID: ${refund.id}`,
    );

    // Find payment by provider payment ID
    const payment = await this.prisma.payment.findFirst({
      where: {
        providerPaymentId: refund.payment_id,
      },
      include: {
        enrollment: true,
      },
    });

    if (!payment) {
      this.logger.warn(
        `Payment not found for Razorpay payment ID: ${refund.payment_id}`,
      );
      return;
    }

    const refundedAmount = new Prisma.Decimal(refund.amount / 100);
    const isFullRefund = refundedAmount.equals(payment.amount);

    // Verify refund hasn't already been processed (idempotency check)
    const metadata = (payment.metadata as Record<string, unknown>) || {};
    const processedRefunds =
      (metadata.processedRefunds as Record<string, unknown>[]) || [];

    if (processedRefunds.some((r) => r.id === refund.id)) {
      this.logger.log(
        `Refund ${refund.id} already processed for payment ${payment.id}`,
      );
      return;
    }

    // Update metadata with refund information
    const updatedMetadata = JSON.parse(
      JSON.stringify({
        ...metadata,
        refundResponse: refund,
        processedRefunds: [
          ...processedRefunds,
          {
            id: refund.id,
            amount: refundedAmount.toNumber(),
            processedAt: new Date().toISOString(),
          },
        ],
        webhookProcessedAt: new Date().toISOString(),
      }),
    );

    try {
      // Use transaction to ensure both payment and enrollment are updated atomically
      await this.prisma.$transaction(async (tx) => {
        // Update payment with refund information
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: isFullRefund
              ? PaymentStatus.REFUNDED
              : PaymentStatus.PARTIALLY_REFUNDED,
            refundedAmount: Prisma.Decimal.add(
              payment.refundedAmount || 0,
              refundedAmount,
            ),
            refundReason: refund.notes?.reason || "Refund processed",
            refundedAt: new Date(),
            metadata: updatedMetadata,
          },
        });

        // If course enrollment and full refund, update enrollment status
        if (
          isFullRefund &&
          payment.paymentType === PaymentType.COURSE_PURCHASE &&
          payment.enrollmentId &&
          payment.enrollment.status !== EnrollmentStatus.REFUNDED
        ) {
          await tx.enrollment.update({
            where: { id: payment.enrollmentId },
            data: { status: EnrollmentStatus.REFUNDED },
          });

          this.logger.log(
            `Enrollment ${payment.enrollmentId} marked as REFUNDED after full refund`,
          );
        }
      });

      this.logger.log(
        `Successfully processed refund.processed webhook for payment ${payment.id}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to process refund.processed webhook: ${error instanceof Error ? error.message : "Unknown error"}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error; // Rethrow for handling in the calling function
    }
  }

  /**
   * Check if a webhook event has already been processed
   * @param eventId Webhook event ID
   * @returns Boolean indicating if event has already been processed
   */
  private async isDuplicateWebhookEvent(eventId: string): Promise<boolean> {
    // Check for existing payment with this event ID in metadata
    const existingPayment = await this.prisma.payment.findFirst({
      where: {
        metadata: {
          path: [WEBHOOK_EVENT_ID_METADATA_KEY],
          array_contains: eventId,
        },
      },
    });

    return !!existingPayment;
  }

  /**
   * Record a webhook event as processed
   * @param eventId Webhook event ID
   */
  private async recordProcessedWebhookEvent(eventId: string): Promise<void> {
    // Find payments that were updated by this webhook event
    // This could be enhanced in the future to be more specific based on event data
    const recentlyUpdatedPayments = await this.prisma.payment.findMany({
      where: {
        updatedAt: {
          gte: new Date(Date.now() - 5 * 60 * 1000), // Last 5 minutes
        },
      },
      orderBy: {
        updatedAt: "desc",
      },
      take: 5,
    });

    // Update their metadata to include this event ID
    for (const payment of recentlyUpdatedPayments) {
      const metadata = payment.metadata as Record<string, unknown>;
      const processedEvents = Array.isArray(
        metadata[WEBHOOK_EVENT_ID_METADATA_KEY],
      )
        ? (metadata[WEBHOOK_EVENT_ID_METADATA_KEY] as string[])
        : [];

      if (!processedEvents.includes(eventId)) {
        await this.prisma.payment.update({
          where: { id: payment.id },
          data: {
            metadata: {
              ...metadata,
              [WEBHOOK_EVENT_ID_METADATA_KEY]: [...processedEvents, eventId],
            },
          },
        });
      }
    }
  }
}
