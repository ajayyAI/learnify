import { AppConfigService } from '@/core/config/config.service';
import { PaginatedResponse } from '@/core/types';
import { getErrorMessage, getErrorStack } from '@/core/utils';
import { EnrollmentQueryDto } from '@/features/admin/enrollment/dto';
import { EnrollmentWithCourseDto } from '@/features/admin/enrollment/dto/enrollment-with-course.dto';
import { EnrollmentRepository } from '@/features/admin/enrollment/repository/enrollment.repository';
import { PaymentLifecycleService } from '@/features/payment/services/payment-lifecycle.service';
import { PriceCalculationHelper } from '@/features/payment/utils/price-calculation.helper';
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
  PaymentStatus,
  PublishStatus,
  UserRole,
} from '@prisma/client';
import { EnrollCourseDto } from './dto';

/**
 * Service for managing course enrollments
 */
@Injectable()
export class EnrollmentService {
  private readonly logger = new Logger(EnrollmentService.name);

  constructor(
    private readonly enrollmentRepository: EnrollmentRepository,
    private readonly prisma: PrismaService,
    private readonly paymentLifecycleService: PaymentLifecycleService,
    private readonly priceCalculationHelper: PriceCalculationHelper,
    private readonly emailService: EmailService,
    private readonly configService: AppConfigService,
  ) {}

  /**
   * Find user enrollments with course details in a single optimized query
   * @param userId User ID
   * @param query Query parameters for filtering and pagination
   * @returns Paginated list of enrollments with course details
   */
  async findUserEnrollmentsWithCourseDetails(
    userId: string,
    query: EnrollmentQueryDto,
  ): Promise<PaginatedResponse<EnrollmentWithCourseDto>> {
    this.logger.log(
      `Retrieving enrollments with course details for user '${userId}' with filters: ${JSON.stringify(query)}`,
    );
    return await this.enrollmentRepository.findUserEnrollmentsWithCourseDetails(
      userId,
      query,
    );
  }

  /**
   * Enroll user in a course - handles both free and paid courses
   * @param userId User ID
   * @param courseId Course ID
   * @param enrollData Enrollment data
   * @param userRole User role for permission checks
   * @returns Enrollment result with payment details if applicable
   */
  async enrollInCourse(
    userId: string,
    courseId: string,
    enrollData: EnrollCourseDto,
    userRole: UserRole,
  ) {
    this.logger.log(`Enrolling user ${userId} in course ${courseId}`);

    try {
      // Verify course exists and get pricing info
      const course = await this.prisma.course.findUnique({
        where: { id: courseId, deletedAt: null },
        select: {
          id: true,
          title: true,
          price: true,
          salePrice: true,
          salePriceEndDate: true,
          status: true,
          slug: true,
        },
      });

      if (!course || course.status !== PublishStatus.PUBLISHED) {
        throw new NotFoundException(
          `Course with ID '${courseId}' not found or not published`,
        );
      }

      // Check for existing enrollment
      const existingEnrollment = await this.prisma.enrollment.findUnique({
        where: {
          userId_courseId: {
            userId,
            courseId,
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

      // If already enrolled with active status (free course), prevent duplicate
      if (
        existingEnrollment &&
        existingEnrollment.status === EnrollmentStatus.ACTIVE &&
        !existingEnrollment.payment
      ) {
        throw new ConflictException('User is already enrolled in this course');
      }

      // Calculate current price
      const currentPrice = this.priceCalculationHelper.calculateCurrentPrice({
        price: course.price,
        salePrice: course.salePrice ?? undefined,
        salePriceEndDate: course.salePriceEndDate ?? undefined,
      });

      // Handle free course enrollment (price = 0)
      if (Number(currentPrice) === 0) {
        return await this.handleFreeCourseEnrollment(
          userId,
          courseId,
          course,
          existingEnrollment,
        );
      }

      // Handle paid course enrollment (price > 0)
      if (Number(currentPrice) > 0) {
        return await this.handlePaidCourseEnrollment(
          userId,
          courseId,
          enrollData,
          userRole,
        );
      }

      throw new BadRequestException('Invalid course pricing configuration');
    } catch (error) {
      this.logger.error(
        `Failed to enroll user ${userId} in course ${courseId}: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      throw error;
    }
  }

  /**
   * Handle enrollment for free courses (price = 0)
   * @param userId User ID
   * @param courseId Course ID
   * @param course Course details
   * @param existingEnrollment Existing enrollment if any
   * @returns Enrollment result
   */
  private async handleFreeCourseEnrollment(
    userId: string,
    courseId: string,
    course: {
      id: string;
      title: string;
      slug: string;
    },
    existingEnrollment: (Enrollment & { payment: Payment | null }) | null,
  ) {
    this.logger.log(`Processing free course enrollment for user ${userId}`);

    return await this.prisma.$transaction(async (tx) => {
      let enrollment: Enrollment;

      if (existingEnrollment) {
        // Update existing enrollment to active
        enrollment = await tx.enrollment.update({
          where: { id: existingEnrollment.id },
          data: {
            status: EnrollmentStatus.ACTIVE,
            enrolledAt: new Date(),
            lastAccessedAt: new Date(),
          },
        });
      } else {
        // Create new enrollment
        enrollment = await tx.enrollment.create({
          data: {
            userId,
            courseId,
            status: EnrollmentStatus.ACTIVE,
            enrolledAt: new Date(),
            lastAccessedAt: new Date(),
          },
        });
      }

      // Update course enrollment count
      await tx.course.update({
        where: { id: courseId },
        data: {
          enrollmentCount: {
            increment: existingEnrollment ? 0 : 1,
          },
        },
      });

      // Send enrollment success email for free course
      try {
        const user = await tx.user.findUnique({
          where: { id: userId },
          select: { email: true, name: true },
        });

        if (user) {
          const courseUrl = `${this.configService.get('FRONTEND_URL')}/courses/${course.slug}`;

          // Send email asynchronously to not delay the response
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
                `Failed to send free enrollment success email: ${getErrorMessage(error)}`,
                getErrorStack(error),
              );
            });
        }
      } catch (emailError) {
        // Log error but don't fail the enrollment
        this.logger.error(
          `Failed to send free enrollment success email: ${getErrorMessage(emailError)}`,
          getErrorStack(emailError),
        );
      }

      return {
        type: 'free_enrollment',
        enrollment: {
          id: enrollment.id,
          status: enrollment.status,
          enrolledAt: enrollment.enrolledAt,
        },
        course: {
          id: course.id,
          title: course.title,
          slug: course.slug,
          price: 0,
        },
        message: 'Successfully enrolled in free course',
      };
    });
  }

  /**
   * Handle enrollment for paid courses (price > 0)
   * @param userId User ID
   * @param courseId Course ID
   * @param enrollData Enrollment data
   * @param _userRole User role (reserved for future use)
   * @returns Payment initiation result
   */
  private async handlePaidCourseEnrollment(
    userId: string,
    courseId: string,
    enrollData: EnrollCourseDto,
    _userRole: UserRole,
  ) {
    this.logger.log(`Processing paid course enrollment for user ${userId}`);

    // Convert enrollment data to payment data format
    const createPaymentData = {
      courseId,
      description: enrollData.description,
      metadata: enrollData.metadata,
      billingAddress: enrollData.billingAddress,
    };

    // Use existing payment lifecycle service for paid courses
    const paymentResult = await this.paymentLifecycleService.initiatePayment(
      userId,
      createPaymentData,
    );

    return {
      type: 'paid_enrollment',
      payment: paymentResult.payment,
      razorpay: paymentResult.razorpay,
      course: paymentResult.course,
      paymentId: paymentResult.paymentId,
      message: 'Payment initiated for course enrollment',
    };
  }
}
