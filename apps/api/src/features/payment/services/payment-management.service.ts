import { BaseRepository } from "@/core/repositories/base.repository";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  EnrollmentStatus,
  Payment,
  PaymentProvider,
  PaymentStatus,
  Prisma,
} from "@prisma/client";
import { PaginatedResponse } from "@learnify/types";
import { PaymentQueryDto, UpdatePaymentStatusDto } from "../dto";

/**
 * Service responsible for payment management operations
 * such as querying, retrieving, and updating payment records
 */
@Injectable()
export class PaymentManagementService extends BaseRepository {
  constructor(private readonly prisma: PrismaService) {
    super(PaymentManagementService.name);
  }

  /**
   * Get paginated list of payments with filtering
   * @param queryDto Query parameters
   * @returns Paginated payment list
   */
  async getPayments(
    queryDto: PaymentQueryDto,
  ): Promise<PaginatedResponse<Payment>> {
    const {
      page = 1,
      limit = 10,
      status,
      provider,
      userId,
      courseId,
    } = queryDto;

    // Build where conditions
    const where: Prisma.PaymentWhereInput = this.buildPaymentWhereClause({
      status,
      provider,
      userId,
      courseId,
    });

    // Get total count and payments
    const [totalItems, items] = await Promise.all([
      this.prisma.payment.count({ where }),
      this.prisma.payment.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: this.getPaymentIncludeOptions(),
      }),
    ]);

    this.logger.debug(
      `Retrieved ${items.length} payments out of ${totalItems} total`,
    );
    return this.createPaginatedResult(items, totalItems, { page, limit });
  }

  /**
   * Get a specific payment by ID
   * @param paymentId Payment ID
   * @returns Payment record with related data
   */
  async getPaymentById(paymentId: string): Promise<Payment> {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: this.getPaymentIncludeOptions(),
    });

    if (!payment) {
      this.logger.warn(`Payment with ID ${paymentId} not found`);
      throw new NotFoundException(`Payment with ID ${paymentId} not found`);
    }

    return payment;
  }

  /**
   * Update payment status and handle associated state changes
   * @param paymentId Payment ID
   * @param updatePaymentStatusDto Status update data
   * @returns Updated payment record
   */
  async updatePaymentStatus(
    paymentId: string,
    updatePaymentStatusDto: UpdatePaymentStatusDto,
  ): Promise<Payment> {
    const { status } = updatePaymentStatusDto;

    // Get current payment to validate transition
    const payment = await this.getPaymentById(paymentId);

    // Validate status transition
    this.validateStatusTransition(payment.status, status);

    // Update payment record
    const updatedPayment = await this.prisma.payment.update({
      where: { id: paymentId },
      data: {
        status,
        ...(status === PaymentStatus.COMPLETED
          ? { completedAt: new Date() }
          : {}),
      },
      include: this.getPaymentIncludeOptions(),
    });

    // Update enrollment status if needed
    if (updatedPayment.enrollmentId) {
      await this.updateEnrollmentStatus(updatedPayment.enrollmentId, status);
    }

    this.logger.log(
      `Payment ${paymentId} status updated from ${payment.status} to ${status}`,
    );

    return updatedPayment;
  }

  /**
   * Get payment inclusions for consistent query results
   * @returns Payment include options
   * @private
   */
  private getPaymentIncludeOptions(): Prisma.PaymentInclude {
    return {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      course: {
        select: {
          id: true,
          title: true,
        },
      },
    };
  }

  /**
   * Build payment where clause from filter parameters
   * @param params Filter parameters
   * @returns Where clause for payment queries
   * @private
   */
  private buildPaymentWhereClause(params: {
    status?: PaymentStatus;
    provider?: PaymentProvider;
    userId?: string;
    courseId?: string;
  }): Prisma.PaymentWhereInput {
    const where: Prisma.PaymentWhereInput = {};

    if (params.status) {
      where.status = params.status;
    }

    if (params.provider) {
      where.provider = params.provider;
    }

    if (params.userId) {
      where.userId = params.userId;
    }

    if (params.courseId) {
      where.courseId = params.courseId;
    }

    return where;
  }

  /**
   * Validate if a payment status transition is allowed
   * @param currentStatus Current payment status
   * @param newStatus New payment status
   * @throws BadRequestException if transition is invalid
   * @private
   */
  private validateStatusTransition(
    currentStatus: PaymentStatus,
    newStatus: PaymentStatus,
  ): void {
    // Define allowed transitions
    const allowedTransitions: Record<PaymentStatus, PaymentStatus[]> = {
      [PaymentStatus.PENDING]: [
        PaymentStatus.COMPLETED,
        PaymentStatus.FAILED,
        PaymentStatus.CANCELLED,
      ],
      [PaymentStatus.COMPLETED]: [
        PaymentStatus.REFUNDED,
        PaymentStatus.PARTIALLY_REFUNDED,
      ],
      [PaymentStatus.FAILED]: [PaymentStatus.PENDING],
      [PaymentStatus.REFUNDED]: [],
      [PaymentStatus.PARTIALLY_REFUNDED]: [PaymentStatus.REFUNDED],
      [PaymentStatus.CANCELLED]: [PaymentStatus.PENDING],
      [PaymentStatus.DISPUTED]: [],
    };

    if (currentStatus === newStatus) {
      return; // No transition needed
    }

    if (!allowedTransitions[currentStatus]?.includes(newStatus)) {
      throw new BadRequestException(
        `Invalid status transition from ${currentStatus} to ${newStatus}`,
      );
    }
  }

  /**
   * Update enrollment status based on payment status
   * @param enrollmentId Enrollment ID
   * @param paymentStatus Payment status
   * @private
   */
  private async updateEnrollmentStatus(
    enrollmentId: string,
    paymentStatus: PaymentStatus,
  ): Promise<void> {
    let enrollmentStatus: EnrollmentStatus | undefined;

    switch (paymentStatus) {
      case PaymentStatus.COMPLETED:
        enrollmentStatus = EnrollmentStatus.ACTIVE;
        break;
      case PaymentStatus.REFUNDED:
        enrollmentStatus = EnrollmentStatus.CANCELED;
        break;
      case PaymentStatus.FAILED:
      case PaymentStatus.CANCELLED:
        enrollmentStatus = EnrollmentStatus.CANCELED;
        break;
      default:
        return; // No enrollment update needed
    }

    if (enrollmentStatus) {
      await this.prisma.enrollment.update({
        where: { id: enrollmentId },
        data: { status: enrollmentStatus },
      });

      this.logger.log(
        `Enrollment ${enrollmentId} status updated to ${enrollmentStatus} based on payment status ${paymentStatus}`,
      );
    }
  }
}
