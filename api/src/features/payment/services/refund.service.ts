import { AppConfigService } from '@/core/config/config.service';
import { EmailService } from '@/infrastructure/email/email.service';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { BadRequestException } from '@nestjs/common';
import {
  EnrollmentStatus,
  Payment,
  PaymentProvider as PaymentProviderEnum,
  PaymentStatus,
  Prisma,
} from '@prisma/client';
import { PAYMENT_METADATA } from '../constants';
import { CreateRefundDto } from '../dto';
import { PaymentMetadata, PaymentProvider } from '../interfaces';
import { RazorpayProvider } from '../providers/razorpay.provider';

/**
 * Service for handling payment refunds
 * Implements best practices for refund processing including:
 * - Validation of refund requests
 * - Updating payment and enrollment records
 * - Processing refund webhooks
 */
@Injectable()
export class RefundService {
  private readonly logger = new Logger(RefundService.name);
  private readonly providerMap: Map<PaymentProviderEnum, PaymentProvider>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly razorpayProvider: RazorpayProvider,
    private readonly emailService: EmailService,
    private readonly configService: AppConfigService,
  ) {
    // Initialize provider map for extensibility
    this.providerMap = new Map();
    this.providerMap.set(PaymentProviderEnum.RAZORPAY, this.razorpayProvider);
  }

  /**
   * Initiate a refund for a payment
   * @param paymentId Payment ID to refund
   * @param createRefundDto Refund details
   * @returns Refund details
   */
  async initiateRefund(paymentId: string, createRefundDto: CreateRefundDto) {
    this.logger.log(`Initiating refund for payment ${paymentId}`);

    // Find and validate the payment
    const payment = await this.findAndValidatePayment(paymentId);

    // Validate refund amount
    const refundAmount = this.validateAndCalculateRefundAmount(
      payment,
      createRefundDto,
    );

    // Get the provider implementation
    const provider = this.getProvider(payment.provider);

    try {
      // Process the refund with the provider
      const refundDetails = await provider.refundPayment(
        payment.providerPaymentId,
        refundAmount,
        {
          reason: createRefundDto.reason || 'Customer requested refund',
        },
      );

      // Update payment record with refund details
      const updatedPayment = await this.updatePaymentWithRefundDetails(
        payment,
        refundAmount,
        refundDetails,
        createRefundDto,
      );

      // Return the refund details
      return {
        id: refundDetails.id,
        amount: refundAmount,
        status: refundDetails.status,
        payment: {
          id: updatedPayment.id,
          status: updatedPayment.status,
        },
      };
    } catch (error) {
      this.logger.error(
        `Failed to process refund for payment ${paymentId}: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }

  /**
   * Find and validate a payment for refund
   * @param paymentId Payment ID to validate
   * @returns Payment record
   */
  private async findAndValidatePayment(paymentId: string): Promise<
    Payment & {
      enrollment: {
        status: EnrollmentStatus;
        id: string;
        userId: string;
        courseId: string;
        updatedAt: Date;
        completedAt: Date | null;
        progressPercentage: number;
        lastLessonId: string | null;
        enrolledAt: Date;
        expiresAt: Date | null;
        lastAccessedAt: Date;
      } | null;
    }
  > {
    // Find the payment record
    const payment = await this.prisma.payment.findUnique({
      where: {
        id: paymentId,
      },
      include: {
        enrollment: true,
      },
    });

    if (!payment) {
      throw new NotFoundException(`Payment with ID ${paymentId} not found`);
    }

    // Check for valid provider payment ID
    if (!payment.providerPaymentId) {
      throw new BadRequestException(
        `Payment with ID ${paymentId} does not have a valid provider payment ID`,
      );
    }

    // Verify payment is in a state that can be refunded
    if (payment.status !== PaymentStatus.COMPLETED.toString()) {
      throw new BadRequestException(
        `Payment with ID ${paymentId} is not in a completed state and cannot be refunded`,
      );
    }

    // Check if payment is already fully refunded
    if (payment.status === PaymentStatus.REFUNDED.toString()) {
      throw new BadRequestException(
        `Payment with ID ${paymentId} is already fully refunded`,
      );
    }

    return payment;
  }

  /**
   * Validate and calculate refund amount
   * @param payment Payment to refund
   * @param createRefundDto Refund details
   * @returns Validated refund amount
   */
  private validateAndCalculateRefundAmount(
    payment: Payment,
    createRefundDto: CreateRefundDto,
  ): number {
    // Check if payment is already partially refunded and validate amount
    if (
      payment.status === PaymentStatus.PARTIALLY_REFUNDED.toString() &&
      createRefundDto.amount &&
      payment.refundedAmount &&
      Number(payment.refundedAmount) + createRefundDto.amount >
        Number(payment.amount)
    ) {
      throw new BadRequestException(
        'Refund amount exceeds the remaining refundable amount',
      );
    }

    // If no amount is specified, refund the full amount
    const refundAmount = createRefundDto.amount || Number(payment.amount);

    // If amount is specified, validate it
    if (createRefundDto.amount) {
      if (createRefundDto.amount <= 0) {
        throw new BadRequestException('Refund amount must be greater than 0');
      }

      if (createRefundDto.amount > Number(payment.amount)) {
        throw new BadRequestException(
          'Refund amount cannot exceed the payment amount',
        );
      }
    }

    return refundAmount;
  }

  /**
   * Update payment record with refund details
   * @param payment Payment to update
   * @param refundAmount Refund amount
   * @param refundDetails Refund details from provider
   * @param createRefundDto Original refund request
   * @returns Updated payment record
   */
  private async updatePaymentWithRefundDetails(
    payment: Payment & {
      enrollment?: {
        status: EnrollmentStatus;
        id: string;
        userId: string;
        courseId: string;
        updatedAt: Date;
        completedAt: Date | null;
        progressPercentage: number;
        lastLessonId: string | null;
        enrolledAt: Date;
        expiresAt: Date | null;
        lastAccessedAt: Date;
      } | null;
    },
    refundAmount: number,
    // biome-ignore lint/suspicious/noExplicitAny: <explanation>
    refundDetails: Record<string, any>,
    createRefundDto: CreateRefundDto,
  ): Promise<Payment> {
    // Calculate new payment status
    const newStatus =
      refundAmount === Number(payment.amount)
        ? PaymentStatus.REFUNDED
        : PaymentStatus.PARTIALLY_REFUNDED;

    // Calculate new refunded amount
    const newRefundedAmount =
      (payment.refundedAmount ? Number(payment.refundedAmount) : 0) +
      refundAmount;

    // Determine if this is a full refund
    const isFullRefund = refundAmount === Number(payment.amount);

    // Store enrollment ID for later use if it exists and this is a full refund
    const enrollmentId = payment.enrollmentId;

    // Update payment record
    const updatedPayment = await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: newStatus,
        // Set enrollmentId to null for full refunds to allow future payments to use this enrollment
        enrollmentId: isFullRefund ? null : payment.enrollmentId,
        refundedAmount: new Prisma.Decimal(newRefundedAmount),
        refundReason: createRefundDto.reason || 'Customer requested refund',
        refundedAt: new Date(),
        metadata: {
          ...(payment.metadata as Prisma.JsonObject),
          refundId: refundDetails.id,
          refundStatus: refundDetails.status as string,
          refundCreatedAt: new Date().toISOString(),
          previousEnrollmentId: isFullRefund ? enrollmentId : undefined, // Store the previous enrollment ID for reference
        } as Prisma.JsonObject,
      },
    });

    // If there's an enrollment, update its status
    if (payment.enrollment) {
      await this.prisma.enrollment.update({
        where: { id: payment.enrollment.id },
        data: {
          status: EnrollmentStatus.REFUNDED,
        },
      });

      // =========
      // EMAIL: Send refund initiated notification (commented out for now): Using refund processed webhook
      // =========
      // try {
      //   // Get user and course details for the email
      //   const user = await this.prisma.user.findUnique({
      //     where: { id: payment.enrollment.userId },
      //     select: { email: true, name: true },
      //   });

      //   const course = await this.prisma.course.findUnique({
      //     where: { id: payment.enrollment.courseId },
      //     select: { title: true },
      //   });

      //   if (user && course && user.email) {
      //     // Send email asynchronously to not delay the response
      //     // biome-ignore lint/complexity/noVoid: <explanation>
      //     void this.emailService
      //       .sendRefundInitiatedEmail({
      //         to: user.email,
      //         userName: user.name || 'there',
      //         courseTitle: course.title,
      //         amount: refundAmount.toString(),
      //         currency: payment.currency,
      //         refundId: refundDetails.id as string,
      //         reason: createRefundDto.reason || 'Customer requested refund',
      //       })
      //       .catch((error) => {
      //         this.logger.error(
      //           `Failed to send refund initiated email: ${error instanceof Error ? error.message : 'Unknown error'}`,
      //           error instanceof Error ? error.stack : undefined,
      //         );
      //       });
      //   }
      // } catch (emailError) {
      //   // Log error but don't fail the operation
      //   this.logger.error(
      //     `Failed to send refund initiated email: ${emailError instanceof Error ? emailError.message : 'Unknown error'}`,
      //     emailError instanceof Error ? emailError.stack : undefined,
      //   );
      // }
    }

    return updatedPayment;
  }

  /**
   * Process refund created webhook
   * @param paymentId Provider payment ID
   * @param refundId Provider refund ID
   * @param eventId Webhook event ID
   * @param refundDetails Refund details from webhook
   * @returns Updated payment
   */
  async processRefundCreated(
    paymentId: string,
    refundId: string,
    eventId: string,
    refundDetails: Record<string, unknown>,
  ): Promise<Payment> {
    this.logger.log(
      `Processing refund created webhook for payment ${paymentId}`,
    );

    try {
      // Find the payment by provider payment ID
      const payment = await this.prisma.payment.findFirst({
        where: { providerPaymentId: paymentId },
        include: {
          enrollment: true,
        },
      });

      if (!payment) {
        throw new NotFoundException(
          `Payment with provider ID ${paymentId} not found`,
        );
      }

      // Check if this webhook event was already processed
      const metadata = payment.metadata as PaymentMetadata;
      const processedEvents =
        (metadata[PAYMENT_METADATA.WEBHOOK_EVENTS] as string[]) || [];

      if (processedEvents.includes(eventId)) {
        this.logger.log(
          `Webhook event ${eventId} already processed for payment`,
        );
        return payment;
      }

      // Calculate refund amount in our currency format
      const refundAmount = Number(refundDetails.amount) / 100; // Convert from paise to rupees

      // Determine if this is a full or partial refund
      const isFullRefund = refundAmount === Number(payment.amount);
      const newStatus = isFullRefund
        ? PaymentStatus.REFUNDED
        : PaymentStatus.PARTIALLY_REFUNDED;

      // Update payment record with refund information
      const updatedPayment = await this.prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: newStatus,
          refundedAmount: isFullRefund
            ? payment.amount
            : payment.refundedAmount
              ? Number(payment.refundedAmount) + refundAmount
              : refundAmount,
          refundedAt: new Date(),
          metadata: {
            ...(payment.metadata as Prisma.JsonObject),
            refundId,
            refundStatus: refundDetails.status as string,
            [PAYMENT_METADATA.WEBHOOK_EVENTS]: [...processedEvents, eventId],
            [PAYMENT_METADATA.WEBHOOK_PROCESSED]: true,
          } as Prisma.JsonObject,
        },
      });

      // If there's an enrollment, update its status
      if (payment.enrollment && isFullRefund) {
        await this.prisma.enrollment.update({
          where: { id: payment.enrollment.id },
          data: {
            status: EnrollmentStatus.REFUNDED,
          },
        });
      }

      return updatedPayment;
    } catch (error) {
      this.logger.error(
        `Failed to process refund created webhook: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }

  /**
   * Process refund processed webhook
   * @param paymentId Provider payment ID
   * @param refundId Provider refund ID
   * @param eventId Webhook event ID
   * @param refundDetails Refund details from webhook
   * @returns Updated payment
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  async processRefundProcessed(
    paymentId: string,
    refundId: string,
    eventId: string,
    _refundDetails: Record<string, unknown>,
  ): Promise<Payment> {
    this.logger.log(
      `Processing refund processed webhook for payment ${paymentId}`,
    );

    try {
      // Find the payment by provider payment ID
      const payment = await this.prisma.payment.findFirst({
        where: { providerPaymentId: paymentId },
        include: {
          enrollment: true,
        },
      });

      if (!payment) {
        throw new NotFoundException(
          `Payment with provider ID ${paymentId} not found`,
        );
      }

      // Check if this webhook event was already processed
      const metadata = payment.metadata as PaymentMetadata;
      const processedEvents =
        (metadata[PAYMENT_METADATA.WEBHOOK_EVENTS] as string[]) || [];

      if (processedEvents.includes(eventId)) {
        this.logger.log(
          `Webhook event ${eventId} already processed for payment`,
        );
        return payment;
      }

      // Store enrollment ID for later use if it exists
      const enrollmentId = payment.enrollmentId;

      // Use a transaction to ensure both payment and enrollment updates are atomic
      const updatedPayment = await this.prisma.$transaction(async (tx) => {
        // Update payment record with refund processed information and detach from enrollment
        const updatedPayment = await tx.payment.update({
          where: { id: payment.id },
          data: {
            // Set enrollmentId to null to allow future payments to use this enrollment
            enrollmentId: null,
            metadata: {
              ...(payment.metadata as Prisma.JsonObject),
              refundId,
              refundStatus: 'processed',
              refundProcessedAt: new Date().toISOString(),
              previousEnrollmentId: enrollmentId, // Store the previous enrollment ID for reference
              [PAYMENT_METADATA.WEBHOOK_EVENTS]: [...processedEvents, eventId],
              [PAYMENT_METADATA.WEBHOOK_PROCESSED]: true,
            } as Prisma.JsonObject,
          },
        });

        // If there was an enrollment, update its status to REFUNDED
        if (enrollmentId) {
          await tx.enrollment.update({
            where: { id: enrollmentId },
            data: {
              status: EnrollmentStatus.REFUNDED,
            },
          });
        }

        return updatedPayment;
      });

      // =========
      // EMAIL: Send refund success notification
      // =========
      try {
        // Get user and course details for the email
        const user = await this.prisma.user.findFirst({
          where: { payments: { some: { id: payment.id } } },
          select: { email: true, name: true },
        });

        const course = await this.prisma.course.findUnique({
          where: { id: payment.courseId || '' },
          select: { title: true },
        });

        const coursesUrl = `${this.configService.get('FRONTEND_URL')}/courses`;

        if (user && course && user.email && payment.amount) {
          // Send email asynchronously to not delay the response
          // biome-ignore lint/complexity/noVoid: <explanation>
          void this.emailService
            .sendRefundSuccessEmail({
              to: user.email,
              userName: user.name || 'there',
              courseTitle: course.title,
              amount: payment.amount.toString(),
              currency: payment.currency,
              refundId: refundId,
              processedDate: new Date().toISOString(),
              coursesUrl,
            })
            .catch((error) => {
              this.logger.error(
                `Failed to send refund success email: ${error instanceof Error ? error.message : 'Unknown error'}`,
                error instanceof Error ? error.stack : undefined,
              );
            });
        }
      } catch (emailError) {
        // Log error but don't fail the operation
        this.logger.error(
          `Failed to send refund success email: ${emailError instanceof Error ? emailError.message : 'Unknown error'}`,
          emailError instanceof Error ? emailError.stack : undefined,
        );
      }

      return updatedPayment;
    } catch (error) {
      this.logger.error(
        `Failed to process refund processed webhook: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }

  /**
   * Process refund failed webhook
   * @param paymentId Provider payment ID
   * @param refundId Provider refund ID
   * @param eventId Webhook event ID
   * @param refundDetails Refund details from webhook
   * @returns Updated payment
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  async processRefundFailed(
    paymentId: string,
    refundId: string,
    eventId: string,
    refundDetails: Record<string, unknown>,
  ): Promise<Payment> {
    this.logger.log(
      `Processing refund failed webhook for payment ${paymentId}`,
    );

    try {
      // Find the payment by provider payment ID
      const payment = await this.prisma.payment.findFirst({
        where: { providerPaymentId: paymentId },
        include: {
          enrollment: true,
        },
      });

      if (!payment) {
        throw new NotFoundException(
          `Payment with provider ID ${paymentId} not found`,
        );
      }

      // Check if this webhook event was already processed
      const metadata = payment.metadata as PaymentMetadata;
      const processedEvents =
        (metadata[PAYMENT_METADATA.WEBHOOK_EVENTS] as string[]) || [];

      if (processedEvents.includes(eventId)) {
        this.logger.log(
          `Webhook event ${eventId} already processed for payment`,
        );
        return payment;
      }

      // Check if there was a previous enrollment ID stored in metadata
      const previousEnrollmentId = (payment.metadata as PaymentMetadata)
        ?.previousEnrollmentId as string | undefined;

      // Use a transaction to ensure both payment and enrollment updates are atomic
      const updatedPayment = await this.prisma.$transaction(async (tx) => {
        // Revert payment status to COMPLETED since refund failed
        const updatedPayment = await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: PaymentStatus.COMPLETED, // Revert to completed status
            // Restore the enrollment ID if it was previously detached
            enrollmentId: previousEnrollmentId || payment.enrollmentId,
            metadata: {
              ...(payment.metadata as Prisma.JsonObject),
              refundId,
              refundStatus: 'failed',
              refundFailedAt: new Date().toISOString(),
              refundFailureReason:
                (refundDetails.notes as string) || 'Unknown reason',
              [PAYMENT_METADATA.WEBHOOK_EVENTS]: [...processedEvents, eventId],
              [PAYMENT_METADATA.WEBHOOK_PROCESSED]: true,
              // Remove the previousEnrollmentId since we're restoring it
              previousEnrollmentId: undefined,
            } as Prisma.JsonObject,
          },
        });

        // If there's an enrollment, ensure it's still active
        if (
          previousEnrollmentId ||
          (payment.enrollment &&
            payment.enrollment.status === EnrollmentStatus.REFUNDED)
        ) {
          const enrollmentId = previousEnrollmentId || payment.enrollment?.id;
          if (enrollmentId) {
            await tx.enrollment.update({
              where: { id: enrollmentId },
              data: {
                status: EnrollmentStatus.ACTIVE,
              },
            });
          }
        }

        return updatedPayment;
      });

      // =========
      // EMAIL: Send refund failed notification
      // =========
      try {
        // Get user and course details for the email
        const user = await this.prisma.user.findFirst({
          where: { payments: { some: { id: payment.id } } },
          select: { email: true, name: true },
        });

        const course = await this.prisma.course.findUnique({
          where: { id: payment.courseId || '' },
          select: { title: true },
        });

        if (user && course && user.email && payment.amount) {
          // Send email asynchronously to not delay the response
          // biome-ignore lint/complexity/noVoid: <explanation>
          void this.emailService
            .sendRefundFailedEmail({
              to: user.email,
              userName: user.name || 'there',
              courseTitle: course.title,
              amount: payment.amount.toString(),
              currency: payment.currency,
              refundId: refundId,
              failureReason:
                (refundDetails.notes as string) || 'Unknown reason',
            })
            .catch((error) => {
              this.logger.error(
                `Failed to send refund failed email: ${error instanceof Error ? error.message : 'Unknown error'}`,
                error instanceof Error ? error.stack : undefined,
              );
            });
        }
      } catch (emailError) {
        // Log error but don't fail the operation
        this.logger.error(
          `Failed to send refund failed email: ${emailError instanceof Error ? emailError.message : 'Unknown error'}`,
          emailError instanceof Error ? emailError.stack : undefined,
        );
      }

      return updatedPayment;
    } catch (error) {
      this.logger.error(
        `Failed to process refund failed webhook: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }

  /**
   * Get the payment provider implementation for a given provider type
   * @param provider Payment provider type
   * @returns Payment provider implementation
   */
  private getProvider(provider: string): PaymentProvider {
    const providerImpl = this.providerMap.get(provider as PaymentProviderEnum);
    if (!providerImpl) {
      throw new BadRequestException(`Provider ${provider} not implemented`);
    }
    return providerImpl;
  }
}
