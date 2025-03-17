import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import {
  EnrollmentStatus,
  Payment,
  PaymentProvider,
  PaymentStatus,
  Prisma,
} from "@prisma/client";
import { RazorpayService } from "./razorpay.service";

const DEFAULT_REFUND_PERIOD_DAYS = 7;

/**
 * Service responsible for payment refund operations
 */
@Injectable()
export class PaymentRefundService {
  private readonly logger = new Logger(PaymentRefundService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly razorpayService: RazorpayService,
  ) {}

  /**
   * Initialize a refund for a payment
   * @param paymentId Payment ID
   * @param amount Refund amount (optional, defaults to full amount)
   * @param reason Refund reason (optional)
   * @returns Updated payment record
   */
  async initiateRefund(
    paymentId: string,
    amount?: number,
    reason?: string,
  ): Promise<Payment> {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: { course: true },
    });

    if (!payment) {
      throw new NotFoundException(`Payment with ID ${paymentId} not found`);
    }

    if (payment.status !== PaymentStatus.COMPLETED) {
      throw new BadRequestException("Only completed payments can be refunded");
    }

    if (payment.provider !== PaymentProvider.RAZORPAY) {
      throw new BadRequestException(
        "Refunds are currently only supported for Razorpay payments",
      );
    }

    if (!payment.providerPaymentId) {
      throw new BadRequestException(
        "Payment has no associated payment provider ID",
      );
    }

    const refundAmountInPaise = amount ? Math.round(amount * 100) : undefined;

    // Process refund with Razorpay
    const refundResponse = await this.razorpayService.refundPayment(
      payment.providerPaymentId,
      refundAmountInPaise,
      { reason: reason || "Refund requested" },
    );

    const refundAmount = refundAmountInPaise
      ? new Prisma.Decimal(refundAmountInPaise / 100)
      : payment.amount;

    const isFullRefund = !amount || refundAmount.equals(payment.amount);

    // Create metadata with refund info

    const updatedMetadata = JSON.parse(
      JSON.stringify({
        ...((payment.metadata as Record<string, unknown>) || {}),
        refundResponse: refundResponse,
      }),
    );

    // Update payment record
    const updatedPayment = await this.prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: isFullRefund
          ? PaymentStatus.REFUNDED
          : PaymentStatus.PARTIALLY_REFUNDED,
        refundedAmount: refundAmount,
        refundReason: reason || "Refund requested",
        refundedAt: new Date(),
        metadata: updatedMetadata,
      },
    });

    // Update enrollment status if full refund
    if (isFullRefund && payment.enrollmentId) {
      await this.prisma.enrollment.update({
        where: { id: payment.enrollmentId },
        data: { status: EnrollmentStatus.CANCELED },
      });
    }

    this.logger.log(
      `Payment ${paymentId} successfully refunded ${isFullRefund ? "fully" : "partially"}`,
    );

    return updatedPayment;
  }

  /**
   * Check if a payment is eligible for refund
   * @param paymentId Payment ID to check
   * @returns Object with eligibility status and reason if not eligible
   */
  async checkRefundEligibility(
    paymentId: string,
  ): Promise<{ eligible: boolean; reason?: string }> {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
    });

    if (!payment) {
      return {
        eligible: false,
        reason: `Payment with ID ${paymentId} not found`,
      };
    }

    if (payment.status !== PaymentStatus.COMPLETED) {
      return {
        eligible: false,
        reason: `Payment is not in COMPLETED status (current: ${payment.status})`,
      };
    }

    if (!payment.completedAt) {
      return { eligible: false, reason: "Payment completion date is missing" };
    }

    // Apply standard refund policy
    const refundDeadline = new Date(payment.completedAt);
    refundDeadline.setDate(
      refundDeadline.getDate() + DEFAULT_REFUND_PERIOD_DAYS,
    );

    if (new Date() > refundDeadline) {
      return {
        eligible: false,
        reason: `Refund period of ${DEFAULT_REFUND_PERIOD_DAYS} days has expired`,
      };
    }

    return { eligible: true };
  }
}
