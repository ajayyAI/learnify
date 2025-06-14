import { randomUUID } from 'node:crypto';
import { AppConfigService } from '@/core/config/config.service';
import { getErrorMessage, getErrorStack } from '@/core/utils';
import { EmailService } from '@/infrastructure/email/email.service';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  Enrollment,
  EnrollmentStatus,
  Payment,
  PaymentProvider as PaymentProviderEnum,
  PaymentStatus,
  PaymentType,
  PublishStatus,
} from '@prisma/client';
import { CreatePaymentDto, VerifyPaymentDto } from '../dto';
import { PaymentMetadata, PaymentProvider } from '../interfaces';
import { RazorpayProvider } from '../providers/razorpay.provider';
import { PriceCalculationHelper } from '../utils';

/**
 * Constants for payment metadata
 */
const PAYMENT_METADATA = {
  ORDER_ID: 'orderId',
  PROVIDER_ORDER_ID: 'providerOrderId',
  IDEMPOTENCY_KEY: 'idempotencyKey',
  WEBHOOK_PROCESSED: 'webhookProcessed',
  WEBHOOK_EVENTS: 'webhookEvents',
  CLIENT_VERIFIED: 'clientVerified',
  PAYMENT_ATTEMPTS: 'paymentAttempts',
};

/**
 * Service responsible for managing the payment lifecycle
 * Implements best practices for payment processing with webhooks as source of truth
 */
@Injectable()
export class PaymentLifecycleService {
  private readonly logger = new Logger(PaymentLifecycleService.name);
  private readonly providerMap: Map<PaymentProviderEnum, PaymentProvider>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly razorpayProvider: RazorpayProvider,
    private readonly priceCalculationHelper: PriceCalculationHelper,
    private readonly emailService: EmailService,
    private readonly configService: AppConfigService,
  ) {
    // Initialize provider map for extensibility
    this.providerMap = new Map();
    this.providerMap.set(PaymentProviderEnum.RAZORPAY, this.razorpayProvider);
  }

  /**
   * Get the appropriate payment provider implementation
   * @param provider Payment provider enum value
   * @returns Payment provider implementation
   */
  private getProvider(provider: PaymentProviderEnum): PaymentProvider {
    const implementation = this.providerMap.get(provider);
    if (!implementation) {
      throw new Error(`Payment provider ${provider} not implemented`);
    }
    return implementation;
  }

  /**
   * Initiate a new payment for a course
   * Implements best practices:
   * - Reuses existing orders when possible
   * - Uses idempotency keys
   * - Stores comprehensive metadata
   * @param userId User initiating the payment
   * @param createPaymentDto Payment details
   * @returns Payment initiation data for client
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: no
  async initiatePayment(userId: string, createPaymentDto: CreatePaymentDto) {
    this.logger.log(`Initiating payment for user ${userId}`);

    // Verify course exists and get pricing info
    const course = await this.prisma.course.findUnique({
      where: { id: createPaymentDto.courseId, deletedAt: null },
      select: {
        id: true,
        title: true,
        price: true,
        salePrice: true,
        salePriceEndDate: true,
        status: true,
      },
    });

    if (!course || course.status !== PublishStatus.PUBLISHED) {
      throw new NotFoundException(
        `Course with ID '${createPaymentDto.courseId}' not found`,
      );
    }

    // Determine the correct price (apply sale price if valid)
    const currentPrice = this.priceCalculationHelper.calculateCurrentPrice({
      price: course.price,
      salePrice: course.salePrice ?? undefined,
      salePriceEndDate: course.salePriceEndDate ?? undefined,
    });

    if (Number(currentPrice) <= 0) {
      throw new BadRequestException('Invalid payment amount');
    }

    // Check for existing enrollment and payment
    const existingEnrollment = await this.prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId,
          courseId: createPaymentDto.courseId,
        },
      },
      include: {
        payment: true,
      },
    });

    // If already enrolled with completed payment, prevent duplicate
    if (
      existingEnrollment?.payment &&
      existingEnrollment.payment.status === PaymentStatus.COMPLETED
    ) {
      throw new ConflictException(
        'User is already enrolled in this course with a completed payment',
      );
    }

    // Check for existing payment in progress
    let existingPayment: Payment | null = null;
    if (existingEnrollment?.payment) {
      existingPayment = await this.prisma.payment.findUnique({
        where: { id: existingEnrollment.payment.id },
      });
    }

    // Generate a unique idempotency key for this payment attempt
    const idempotencyKey = `payment_${userId}_${createPaymentDto.courseId}_${randomUUID().split('-')[0]}`;

    // Reuse existing order if available and still valid
    if (
      existingPayment &&
      existingPayment.status === PaymentStatus.PENDING &&
      existingPayment.metadata &&
      (existingPayment.metadata as PaymentMetadata)[
        PAYMENT_METADATA.PROVIDER_ORDER_ID
      ]
    ) {
      try {
        const provider = this.getProvider(existingPayment.provider);
        const orderId = (existingPayment.metadata as PaymentMetadata)[
          PAYMENT_METADATA.PROVIDER_ORDER_ID
        ] as string;

        // Fetch order to check if it's still valid
        const order = await provider.fetchOrder(orderId);

        if (order.status === 'created') {
          // Order is still valid, update payment record with new attempt
          const paymentAttempts =
            (((existingPayment.metadata as PaymentMetadata)[
              PAYMENT_METADATA.PAYMENT_ATTEMPTS
            ] as number) || 0) + 1;

          const updatedPayment = await this.prisma.payment.update({
            where: { id: existingPayment.id },
            data: {
              metadata: JSON.parse(
                JSON.stringify({
                  ...(existingPayment.metadata as object),
                  [PAYMENT_METADATA.IDEMPOTENCY_KEY]: idempotencyKey,
                  [PAYMENT_METADATA.PAYMENT_ATTEMPTS]: paymentAttempts,
                  lastAttemptAt: new Date().toISOString(),
                }),
              ),
            },
          });

          // Return existing order details for client
          return {
            payment: {
              id: updatedPayment.id,
              amount: updatedPayment.amount,
              currency: updatedPayment.currency,
              status: updatedPayment.status,
            },
            razorpay: {
              orderId: orderId,
              amount: Number(updatedPayment.amount) * 100, // Convert to paise for client
              currency: updatedPayment.currency,
            },
            course: {
              id: course.id,
              title: course.title,
              price: currentPrice,
            },
            paymentId: updatedPayment.id,
          };
        }
      } catch (error) {
        // Order fetch failed or order is invalid, create a new one below
        this.logger.warn(
          `Failed to reuse existing order for payment ${existingPayment.id}: ${getErrorMessage(error)}`,
          getErrorStack(error),
        );
      }
    }

    // Create a new payment record and order
    try {
      // Start a transaction
      return await this.prisma.$transaction(async (tx) => {
        // If there's an existing failed payment, delete it
        if (
          existingPayment &&
          (existingPayment.status === PaymentStatus.FAILED ||
            existingPayment.status === PaymentStatus.CANCELLED)
        ) {
          await tx.payment.delete({ where: { id: existingPayment.id } });
        }

        // Create or update enrollment record
        let enrollment: Enrollment;
        if (existingEnrollment) {
          // Extract just the enrollment fields, excluding any relations
          const { payment, ...enrollmentData } = existingEnrollment;
          enrollment = enrollmentData as Enrollment;
        } else {
          enrollment = await tx.enrollment.create({
            data: {
              userId,
              courseId: createPaymentDto.courseId,
              status: EnrollmentStatus.PENDING,
            },
          });
        }

        // Create a new payment record
        const payment = await tx.payment.create({
          data: {
            userId,
            courseId: createPaymentDto.courseId,
            enrollmentId: enrollment.id,
            amount: currentPrice,
            currency: 'INR', // Default to INR
            provider: PaymentProviderEnum.RAZORPAY, // Default to Razorpay
            status: PaymentStatus.PENDING,
            paymentType: PaymentType.COURSE_PURCHASE,
            metadata: JSON.parse(
              JSON.stringify({
                [PAYMENT_METADATA.IDEMPOTENCY_KEY]: idempotencyKey,
                [PAYMENT_METADATA.PAYMENT_ATTEMPTS]: 1,
                createdAt: new Date().toISOString(),
              }),
            ),
          },
        });

        // Create order with payment provider
        const provider = this.getProvider(payment.provider);
        const order = await provider.createOrder({
          amount: Number(payment.amount),
          currency: payment.currency,
          receiptId: `receipt_${payment.id}`,
          notes: {
            paymentId: payment.id,
            userId,
            courseId: createPaymentDto.courseId,
          },
        });

        // Update payment with order details
        const updatedPayment = await tx.payment.update({
          where: { id: payment.id },
          data: {
            metadata: JSON.parse(
              JSON.stringify({
                ...(payment.metadata as object),
                [PAYMENT_METADATA.PROVIDER_ORDER_ID]: order.id,
                orderCreatedAt: new Date().toISOString(),
              }),
            ),
          },
        });

        // Return payment and order details for client
        return {
          payment: {
            id: updatedPayment.id,
            amount: updatedPayment.amount,
            currency: updatedPayment.currency,
            status: updatedPayment.status,
          },
          razorpay: {
            orderId: order.id,
            amount: Number(updatedPayment.amount) * 100, // Convert to paise for client
            currency: updatedPayment.currency,
          },
          course: {
            id: course.id,
            title: course.title,
            price: currentPrice,
          },
          paymentId: updatedPayment.id,
        };
      });
    } catch (error) {
      this.logger.error(
        `Payment initiation failed: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      throw error;
    }
  }

  /**
   * Verify payment after client-side callback
   * BEST PRACTICE: This only marks the payment as client-verified
   * Actual payment status update happens via webhooks
   * @param verifyPaymentDto Payment verification data
   * @returns Updated payment record
   */
  async verifyPayment(verifyPaymentDto: VerifyPaymentDto): Promise<Payment> {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } =
      verifyPaymentDto;

    this.logger.log(`Verifying payment for order ${razorpayOrderId}`);

    try {
      // Find payment by Razorpay order ID
      const payment = await this.prisma.payment.findFirst({
        where: {
          metadata: {
            path: [PAYMENT_METADATA.PROVIDER_ORDER_ID],
            equals: razorpayOrderId,
          },
        },
        include: {
          enrollment: true,
        },
      });

      if (!payment) {
        this.logger.warn(`Payment not found for order ID: ${razorpayOrderId}`);
        throw new NotFoundException(
          `Payment with order ID ${razorpayOrderId} not found`,
        );
      }

      // Verify signature
      const provider = this.getProvider(payment.provider);
      const isSignatureValid = provider.verifyPaymentSignature({
        orderId: razorpayOrderId,
        paymentId: razorpayPaymentId,
        signature: razorpaySignature,
      });

      if (!isSignatureValid) {
        throw new BadRequestException('Invalid payment signature');
      }

      // Fetch payment details from provider
      const paymentDetails = await provider.fetchPayment(razorpayPaymentId);

      // Update payment metadata with client verification
      // BEST PRACTICE: Don't change payment status yet - wait for webhook
      const updatedMetadata = JSON.parse(
        JSON.stringify({
          ...(payment.metadata as object),
          [PAYMENT_METADATA.CLIENT_VERIFIED]: true,
          clientVerifiedAt: new Date().toISOString(),
          razorpayPaymentId,
          razorpaySignature,
          paymentDetails: JSON.parse(JSON.stringify(paymentDetails)),
        }),
      );

      // Update payment record with verification details
      const updatedPayment = await this.prisma.payment.update({
        where: { id: payment.id },
        data: {
          providerPaymentId: razorpayPaymentId,
          metadata: updatedMetadata,
        },
        include: {
          enrollment: true,
        },
      });

      // If payment is already completed (via webhook), return success
      if (payment.status === PaymentStatus.COMPLETED) {
        return updatedPayment;
      }

      // Check if payment is authorized/captured in Razorpay
      if (
        paymentDetails.status === 'authorized' ||
        paymentDetails.status === 'captured'
      ) {
        // BEST PRACTICE: Update UI status for immediate feedback
        // But don't activate enrollment until webhook confirms
        return await this.prisma.payment.update({
          where: { id: payment.id },
          data: {
            status: PaymentStatus.PENDING, // Keep as pending until webhook confirms
            metadata: JSON.parse(
              JSON.stringify({
                ...updatedMetadata,
                clientPaymentStatus: 'success', // For UI feedback only
                awaitingWebhookConfirmation: true,
              }),
            ),
          },
          include: {
            enrollment: true,
          },
        });
      }

      // Payment verification failed at provider level
      return await this.prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.FAILED,
          metadata: JSON.parse(
            JSON.stringify({
              ...updatedMetadata,
              clientPaymentStatus: 'failed',
              failureReason: 'Payment verification failed at provider',
            }),
          ),
        },
        include: {
          enrollment: true,
        },
      });
    } catch (error) {
      this.logger.error(
        `Payment verification failed: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      throw error;
    }
  }

  /**
   * Process payment captured webhook
   * BEST PRACTICE: This is the source of truth for payment completion
   * @param orderId Provider order ID
   * @param paymentId Provider payment ID
   * @param eventId Webhook event ID
   * @returns Updated payment
   */
  async processPaymentCaptured(
    orderId: string,
    paymentId: string,
    eventId: string,
  ): Promise<Payment> {
    this.logger.log(`Processing payment captured webhook for order ${orderId}`);

    try {
      // Find payment by provider order ID
      const payment = await this.prisma.payment.findFirst({
        where: {
          metadata: {
            path: [PAYMENT_METADATA.PROVIDER_ORDER_ID],
            equals: orderId,
          },
        },
        include: {
          enrollment: true,
        },
      });

      if (!payment) {
        throw new NotFoundException(
          `Payment with order ID ${orderId} not found`,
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

      // Fetch payment details from provider
      const provider = this.getProvider(payment.provider);
      const paymentDetails = await provider.fetchPayment(paymentId);

      // Verify payment is actually captured/authorized
      if (
        paymentDetails.status !== 'captured' &&
        paymentDetails.status !== 'authorized'
      ) {
        throw new BadRequestException(
          `Payment status is ${paymentDetails.status}, not captured or authorized`,
        );
      }

      // Update payment and enrollment in a transaction
      return await this.prisma.$transaction(async (tx) => {
        // Update payment record
        const updatedPayment = await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: PaymentStatus.COMPLETED,
            providerPaymentId: paymentId,
            completedAt: new Date(),
            metadata: JSON.parse(
              JSON.stringify({
                ...metadata,
                [PAYMENT_METADATA.WEBHOOK_PROCESSED]: true,
                [PAYMENT_METADATA.WEBHOOK_EVENTS]: [
                  ...processedEvents,
                  eventId,
                ],
                webhookProcessedAt: new Date().toISOString(),
                paymentDetails: JSON.parse(JSON.stringify(paymentDetails)),
              }),
            ),
          },
          include: {
            enrollment: true,
          },
        });

        // Activate enrollment
        if (payment.enrollmentId) {
          await tx.enrollment.update({
            where: { id: payment.enrollmentId },
            data: {
              status: EnrollmentStatus.ACTIVE,
              enrolledAt: new Date(),
            },
          });
        }

        // Update course enrollment count
        if (payment.courseId) {
          await tx.course.update({
            where: { id: payment.courseId },
            data: {
              enrollmentCount: {
                increment: 1,
              },
            },
          });
        }

        // =========
        // EMAIL: Send enrollment success notification
        // =========
        try {
          if (payment.userId && payment.courseId) {
            const user = await tx.user.findUnique({
              where: { id: payment.userId },
              select: { email: true, name: true },
            });

            const course = await tx.course.findUnique({
              where: { id: payment.courseId },
              select: { title: true, slug: true },
            });

            const courseUrl = `${this.configService.get('FRONTEND_URL')}/courses/${course.slug}`;

            if (user && course) {
              // Send email outside transaction to prevent rollback if email fails
              // biome-ignore lint/complexity/noVoid: <explanation>
              void this.emailService
                .sendEnrollmentSuccessEmail({
                  to: user.email,
                  userName: user.name || 'there',
                  courseTitle: course.title,
                  courseUrl: courseUrl,
                })
                .catch((error) => {
                  this.logger.error(
                    `Failed to send enrollment success email: ${getErrorMessage(
                      error,
                    )}`,
                    getErrorStack(error),
                  );
                });
            }
          }
        } catch (emailError) {
          // Log error but don't fail the transaction
          this.logger.error(
            `Failed to send enrollment success email: ${getErrorMessage(
              emailError,
            )}`,
            getErrorStack(emailError),
          );
        }

        return updatedPayment;
      });
    } catch (error) {
      this.logger.error(
        `Failed to process payment captured webhook: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      throw error;
    }
  }

  /**
   * Process payment failed webhook
   * @param orderId Provider order ID
   * @param paymentId Provider payment ID
   * @param eventId Webhook event ID
   * @param failureDetails Failure details
   * @returns Updated payment
   */
  async processPaymentFailed(
    orderId: string,
    paymentId: string,
    eventId: string,
    failureDetails: Record<string, string | undefined>,
  ): Promise<Payment> {
    this.logger.log(`Processing payment failed webhook for order ${orderId}`);

    try {
      // Find payment by provider order ID
      const payment = await this.prisma.payment.findFirst({
        where: {
          metadata: {
            path: [PAYMENT_METADATA.PROVIDER_ORDER_ID],
            equals: orderId,
          },
        },
      });

      if (!payment) {
        throw new NotFoundException(
          `Payment with order ID ${orderId} not found`,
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

      // Update payment status to failed
      const updatedPayment = await this.prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.FAILED,
          providerPaymentId: paymentId,
          metadata: JSON.parse(
            JSON.stringify({
              ...metadata,
              [PAYMENT_METADATA.WEBHOOK_EVENTS]: [...processedEvents, eventId],
              [PAYMENT_METADATA.WEBHOOK_PROCESSED]: true,
              failureDetails,
            }),
          ),
        },
        include: {
          course: {
            select: {
              title: true,
              slug: true,
            },
          },
          user: {
            select: { email: true, name: true },
          },
        },
      });

      // =========
      // EMAIL: Send payment failed notification
      // =========
      try {
        if (updatedPayment.user && updatedPayment.course) {
          const failureReason =
            (failureDetails.description as string) ||
            'Payment processing failed';

          const paymentUrl = `${this.configService.get('FRONTEND_URL')}/courses/${updatedPayment.course.slug}`;

          // Send email asynchronously to not delay the response
          // biome-ignore lint/complexity/noVoid: <explanation>
          void this.emailService
            .sendPaymentFailedEmail({
              to: updatedPayment.user.email,
              userName: updatedPayment.user.name || 'there',
              courseTitle: updatedPayment.course.title,
              amount: updatedPayment.amount.toString(),
              currency: updatedPayment.currency,
              failureReason: failureReason,
              paymentUrl: paymentUrl,
            })
            .catch((error) => {
              this.logger.error(
                `Failed to send payment failed email: ${getErrorMessage(error)}`,
                getErrorStack(error),
              );
            });
        }
      } catch (emailError) {
        // Log error but don't fail the operation
        this.logger.error(
          `Failed to send payment failed email: ${getErrorMessage(emailError)}`,
          getErrorStack(emailError),
        );
      }

      return updatedPayment;
    } catch (error) {
      this.logger.error(
        `Failed to process payment failed webhook: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      throw error;
    }
  }

  /**
   * Get payment status by ID
   * @param paymentId Internal payment ID
   * @returns Payment status details
   */
  async getPaymentStatus(paymentId: string) {
    try {
      const payment = await this.prisma.payment.findUnique({
        where: { id: paymentId },
        include: {
          enrollment: true,
        },
      });

      if (!payment) {
        throw new NotFoundException(`Payment with ID ${paymentId} not found`);
      }

      // Base response object with all common fields
      const baseResponse = {
        id: payment.id,
        userId: payment.userId,
        status: payment.status,
        clientVerified: Boolean(
          (payment.metadata as PaymentMetadata)?.[
            PAYMENT_METADATA.CLIENT_VERIFIED
          ],
        ),
        webhookProcessed: Boolean(
          (payment.metadata as PaymentMetadata)?.[
            PAYMENT_METADATA.WEBHOOK_PROCESSED
          ],
        ),
        enrollmentStatus: payment.enrollment?.status,
        amount: payment.amount,
        currency: payment.currency,
        createdAt: payment.createdAt,
        updatedAt: payment.updatedAt,
        completedAt: payment.completedAt,
        courseId: payment.courseId,
        providerPaymentId: payment.providerPaymentId,
      };

      // If payment is pending but client verified, check with provider
      if (
        payment.status === PaymentStatus.PENDING &&
        payment.providerPaymentId &&
        (payment.metadata as PaymentMetadata)?.[
          PAYMENT_METADATA.CLIENT_VERIFIED
        ]
      ) {
        try {
          const provider = this.getProvider(payment.provider);
          const paymentDetails = await provider.fetchPayment(
            payment.providerPaymentId,
          );

          // Return enhanced status info with provider details
          return {
            ...baseResponse,
            providerStatus: paymentDetails.status,
          };
        } catch (error) {
          this.logger.warn(
            `Failed to fetch payment details from provider for payment ${paymentId}: ${
              error instanceof Error ? error.message : 'Unknown error'
            }`,
          );

          // Return base response without provider details
          return baseResponse;
        }
      }

      // Return base response for non-pending or non-verified payments
      return baseResponse;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get payment by provider order ID
   * @param orderId Provider order ID
   * @returns Payment record
   */
  async getPaymentByOrderId(orderId: string): Promise<Payment> {
    const payment = await this.prisma.payment.findFirst({
      where: {
        metadata: {
          path: [PAYMENT_METADATA.PROVIDER_ORDER_ID],
          equals: orderId,
        },
      },
      include: {
        enrollment: true,
      },
    });

    if (!payment) {
      throw new NotFoundException(`Payment with order ID ${orderId} not found`);
    }

    return payment;
  }

  /**
   * Get payment by provider payment ID
   * @param paymentId Provider payment ID
   * @returns Payment record
   */
  async getPaymentByProviderPaymentId(paymentId: string): Promise<Payment> {
    const payment = await this.prisma.payment.findFirst({
      where: { providerPaymentId: paymentId },
      include: {
        enrollment: true,
      },
    });

    if (!payment) {
      throw new NotFoundException(
        `Payment with provider payment ID ${paymentId} not found`,
      );
    }

    return payment;
  }
}
