import { randomUUID } from "node:crypto";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import {
  EnrollmentStatus,
  Payment,
  PaymentProvider,
  PaymentStatus,
  PaymentType,
  PublishStatus,
} from "@prisma/client";
import {
  PAYMENT_IDEMPOTENCY_PREFIX,
  PAYMENT_REQUEST_METADATA_KEY,
} from "../constants/payment-constants";
import { CreatePaymentDto, VerifyPaymentDto } from "../dto";
import { PaymentValidationHelper } from "../utils/payment-validation.helper";
import { PriceCalculationHelper } from "../utils/price-calculation.helper";
import { RazorpayService } from "./razorpay.service";

/**
 * Service responsible for core payment operations like initiation and verification
 */
@Injectable()
export class PaymentOperationsService {
  private readonly logger = new Logger(PaymentOperationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly razorpayService: RazorpayService,
    private readonly priceCalculationHelper: PriceCalculationHelper,
    private readonly paymentValidationHelper: PaymentValidationHelper,
  ) {}

  /**
   * Initiate a new payment for a course purchase
   * @param userId User initiating the payment
   * @param createPaymentDto Payment details
   * @returns Payment initiation response with order details
   */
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

    // Check for existing enrollment that's already paid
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

    if (
      existingEnrollment?.payment &&
      existingEnrollment.payment.status === PaymentStatus.COMPLETED
    ) {
      throw new ConflictException(
        "User is already enrolled in this course with a completed payment",
      );
    }

    // Check for existing payment in progress
    if (
      existingEnrollment?.payment &&
      (existingEnrollment.payment.status === PaymentStatus.PENDING ||
        existingEnrollment.payment.status === PaymentStatus.DISPUTED)
    ) {
      throw new ConflictException(
        "A payment for this course is already in progress. Please complete the existing payment or try again later.",
      );
    }

    // If there's a failed payment, we'll delete it to allow a new attempt
    if (
      existingEnrollment?.payment &&
      existingEnrollment.payment.status === PaymentStatus.FAILED
    ) {
      await this.prisma.payment.delete({
        where: { id: existingEnrollment.payment.id },
      });
    }

    // Determine the correct price (apply sale price if valid)
    const currentPrice =
      this.priceCalculationHelper.calculateCurrentPrice(course);

    // Validate payment amount
    if (!this.paymentValidationHelper.isValidAmount(currentPrice)) {
      throw new BadRequestException("Invalid payment amount");
    }

    const idempotencyKey = `${PAYMENT_IDEMPOTENCY_PREFIX}_${userId}_${createPaymentDto.courseId}_${Date.now()}`;
    const shortUuid = randomUUID().split("-")[0];
    const receipt = `receipt_${shortUuid}`;

    try {
      // Create Razorpay order
      const razorpayOrder = await this.razorpayService.createOrder({
        amount: currentPrice.toNumber(),
        receiptId: receipt,
        notes: {
          courseId: createPaymentDto.courseId,
          userId,
          paymentType: PaymentType.COURSE_PURCHASE,
          idempotencyKey,
        },
      });

      // Create or update enrollment and payment record in a transaction
      const result = await this.prisma.$transaction(async (tx) => {
        // Create or update enrollment
        const enrollment = await tx.enrollment.upsert({
          where: {
            userId_courseId: {
              userId,
              courseId: createPaymentDto.courseId,
            },
          },
          update: {
            lastAccessedAt: new Date(),
            status: EnrollmentStatus.PENDING,
          },
          create: {
            userId,
            courseId: createPaymentDto.courseId,
            status: EnrollmentStatus.PENDING,
          },
        });

        // Create payment record in database
        const payment = await tx.payment.create({
          data: {
            userId,
            courseId: createPaymentDto.courseId,
            enrollmentId: enrollment.id,
            amount: currentPrice,
            currency: "INR",
            provider: PaymentProvider.RAZORPAY,
            paymentType: PaymentType.COURSE_PURCHASE,
            providerPaymentId: null, // Will be updated after payment
            providerCustomerId: null, // Will be updated if available
            metadata: {
              orderId: razorpayOrder.id,
              receipt,
              idempotencyKey,
              [PAYMENT_REQUEST_METADATA_KEY]: JSON.parse(
                JSON.stringify(createPaymentDto),
              ),
              ...createPaymentDto.metadata,
            },
            status: PaymentStatus.PENDING,
          },
        });

        return { enrollment, payment };
      });

      this.logger.log(
        `Payment initiated: PaymentID=${result.payment.id}, EnrollmentID=${result.enrollment.id}, OrderID=${razorpayOrder.id}`,
      );

      // Return payment details and Razorpay order info
      return {
        paymentId: result.payment.id,
        enrollmentId: result.enrollment.id,
        razorpay: {
          orderId: razorpayOrder.id,
          amount: Number(razorpayOrder.amount),
          currency: razorpayOrder.currency,
        },
        course: {
          id: course.id,
          title: course.title,
          price: Number(currentPrice),
        },
      };
    } catch (error) {
      this.logger.error(
        `Payment initiation failed for user ${userId}, courseId ${createPaymentDto.courseId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Verify a payment after Razorpay callback
   * @param verifyPaymentDto Payment verification data
   * @returns Updated payment record
   */
  async verifyPayment(verifyPaymentDto: VerifyPaymentDto): Promise<Payment> {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } =
      verifyPaymentDto;
    this.logger.log(`Verifying payment with order ID: ${razorpayOrderId}`);

    try {
      // Verify payment signature
      const isValidSignature = this.razorpayService.verifyPaymentSignature({
        orderId: razorpayOrderId,
        paymentId: razorpayPaymentId,
        signature: razorpaySignature,
      });

      if (!isValidSignature) {
        this.logger.warn(
          `Invalid payment signature for order: ${razorpayOrderId}`,
        );
        throw new BadRequestException("Invalid payment signature");
      }

      // Find the payment with this order ID
      const payment = await this.prisma.payment.findFirst({
        where: {
          metadata: {
            path: ["orderId"],
            equals: razorpayOrderId,
          },
        },
        include: {
          enrollment: true,
        },
      });

      if (!payment) {
        this.logger.warn(
          `Payment record not found for order ID: ${razorpayOrderId}`,
        );
        throw new NotFoundException(
          `Payment with order ID ${razorpayOrderId} not found`,
        );
      }

      // Check if payment has already been processed (idempotency)
      if (payment.status === PaymentStatus.COMPLETED) {
        this.logger.log(
          `Payment already verified and completed: OrderID=${razorpayOrderId}, PaymentID=${payment.id}`,
        );
        return payment;
      }

      // Fetch payment details from Razorpay
      const razorpayPayment =
        await this.razorpayService.fetchPayment(razorpayPaymentId);

      // Check if payment is captured/authorized
      const isSuccessful =
        razorpayPayment.status === "captured" ||
        razorpayPayment.status === "authorized";

      // Create a new metadata object with updated values
      // Using JSON.stringify and parse to ensure the object can be properly serialized
      const updatedMetadata = JSON.parse(
        JSON.stringify({
          ...((payment.metadata as Record<string, unknown>) || {}),
          paymentResponse: razorpayPayment,
          verifiedAt: new Date().toISOString(),
        }),
      );

      // Update payment and enrollment in a transaction
      const result = await this.prisma.$transaction(async (tx) => {
        // Update payment record
        const updatedPayment = await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: isSuccessful
              ? PaymentStatus.COMPLETED
              : PaymentStatus.FAILED,
            providerPaymentId: razorpayPaymentId,
            completedAt: isSuccessful ? new Date() : null,
            metadata: updatedMetadata,
          },
          include: {
            enrollment: true,
          },
        });

        // If payment was successful, update the enrollment
        if (isSuccessful && payment.enrollmentId) {
          await tx.enrollment.update({
            where: { id: payment.enrollmentId },
            data: {
              status: EnrollmentStatus.ACTIVE,
              lastAccessedAt: new Date(),
            },
          });
        }

        return updatedPayment;
      });

      this.logger.log(
        `Payment verification completed: OrderID=${razorpayOrderId}, PaymentID=${payment.id}, Status=${isSuccessful ? "SUCCESS" : "FAILED"}`,
      );

      return result;
    } catch (error) {
      this.logger.error(
        `Payment verification failed for order ${razorpayOrderId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}
