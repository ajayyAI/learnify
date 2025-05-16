import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import {
  Course,
  EnrollmentStatus,
  Prisma,
  PublishStatus,
} from "@prisma/client";
import { CourseAccessStatus } from "@learnify/types";
import {
  ERROR_MESSAGES,
  INCLUDE_OPTIONS,
  LOG_MESSAGES,
} from "../constants/course.constants";
import { StatusUpdateDto } from "../dto/status-update.dto";
import {
  CourseMetrics,
  CourseStatusResponse,
  ValidationResult,
} from "../interfaces";
import { CourseValidationService } from "../services/course-validation.service";

// Use a more flexible type to handle Prisma's complex nested objects
type CourseWithRelations = Course & {
  [key: string]: unknown;
};

/**
 * Service for managing course publication status
 */
@Injectable()
export class CourseStatusService {
  private readonly logger = new Logger(CourseStatusService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly validationService: CourseValidationService,
  ) {}

  async courseEnrollmentStatus(
    courseId: string,
    userId: string,
  ): Promise<CourseAccessStatus> {
    if (!userId) {
      return CourseAccessStatus.NOT_ENROLLED;
    }
    const enrollment = await this.prisma.enrollment.findFirst({
      where: {
        userId,
        courseId,
        status: {
          in: [EnrollmentStatus.ACTIVE, EnrollmentStatus.COMPLETED],
        },
      },
    });

    if (!enrollment) {
      return CourseAccessStatus.NOT_ENROLLED;
    }

    return enrollment.status === EnrollmentStatus.COMPLETED ||
      enrollment.status === EnrollmentStatus.ACTIVE
      ? CourseAccessStatus.ENROLLED
      : CourseAccessStatus.NOT_ENROLLED;
  }

  /**
   * Update course status (publish/unpublish/archive)
   * @param id - Course ID
   * @param data - Status update data
   * @returns The updated course status response
   * @throws NotFoundException if the course is not found
   * @throws BadRequestException if validation fails
   * @throws ConflictException if state transition is not allowed
   */
  async updateStatus(
    id: string,
    data: StatusUpdateDto,
  ): Promise<CourseStatusResponse> {
    // Get course with all necessary related data for validation
    const course = await this.getCourseForStatusChange(id);
    const previousStatus = course.status;

    // If status hasn't changed, return early
    if (course.status === data.status) {
      this.logger.log(
        `Course ${id} is already in ${data.status} status, no action needed`,
      );
      return {
        course,
        previousStatus,
        statusChangedAt: new Date(),
      };
    }

    // Validate status transition
    this.validateStatusTransition(course.status, data.status, id);

    try {
      // Perform status-specific validation
      await this.validateForStatusChange(id, course, data.status);

      // Execute the status update transaction
      const updatedCourse = await this.executeStatusUpdateTransaction(
        id,
        data.status,
        course,
      );

      return {
        course: updatedCourse,
        previousStatus,
        statusChangedAt: new Date(),
      };
    } catch (error) {
      this.logger.error(
        `Failed to update course ${id} status to ${data.status}`,
        { error },
      );

      if (
        error instanceof BadRequestException ||
        error instanceof ConflictException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      throw new BadRequestException(
        `Failed to update course status: ${error.message || "Unknown error"}`,
      );
    }
  }

  /**
   * Validate that the requested status transition is allowed
   * @param currentStatus - Current course status
   * @param newStatus - Requested new status
   * @param courseId - Course ID (for logging)
   * @throws ConflictException if transition is not allowed
   */
  private validateStatusTransition(
    currentStatus: PublishStatus,
    newStatus: PublishStatus,
    courseId: string,
  ): void {
    this.logger.log(
      `Validating status transition from ${currentStatus} to ${newStatus} for course ${courseId}`,
    );

    // Define allowed transitions
    const allowedTransitions: Record<PublishStatus, PublishStatus[]> = {
      [PublishStatus.DRAFT]: [PublishStatus.PUBLISHED, PublishStatus.ARCHIVED],
      [PublishStatus.PUBLISHED]: [PublishStatus.DRAFT, PublishStatus.ARCHIVED],
      [PublishStatus.ARCHIVED]: [PublishStatus.DRAFT],
    };

    if (!allowedTransitions[currentStatus]?.includes(newStatus)) {
      const error = `Cannot transition course from ${currentStatus} to ${newStatus}`;
      this.logger.error(error, { courseId });

      throw new ConflictException(error);
    }
  }

  /**
   * Perform status-specific validation for a status change
   * @param id - Course ID
   * @param course - Course with related data
   * @param newStatus - Target status
   * @throws BadRequestException or ConflictException if validation fails
   */
  private async validateForStatusChange(
    id: string,
    course: CourseWithRelations,
    newStatus: PublishStatus,
  ): Promise<void> {
    this.logger.log(`Validating course ${id} for transition to ${newStatus}`);

    let validationResult: ValidationResult;

    if (newStatus === PublishStatus.PUBLISHED) {
      validationResult =
        await this.validationService.validateForPublish(course);

      if (!validationResult.isValid) {
        this.logger.error(
          `Course ${id} failed publication validation with ${validationResult.errors.length} errors`,
          { errors: validationResult.errors },
        );

        throw new BadRequestException({
          message: ERROR_MESSAGES.MISSING_REQUIREMENTS,
          details: validationResult.errors,
        });
      }
    } else if (
      newStatus === PublishStatus.DRAFT &&
      course.status === PublishStatus.PUBLISHED
    ) {
      validationResult = await this.validationService.validateForUnpublish(id);

      if (!validationResult.isValid) {
        this.logger.error(
          `Course ${id} failed unpublish validation with ${validationResult.errors.length} errors`,
          { errors: validationResult.errors },
        );

        throw new ConflictException({
          message: ERROR_MESSAGES.UNPUBLISH_WITH_ENROLLED,
          details: validationResult.errors,
        });
      }
    } else if (newStatus === PublishStatus.ARCHIVED) {
      validationResult = await this.validationService.validateForArchive(id);

      if (!validationResult.isValid) {
        this.logger.error(
          `Course ${id} failed archive validation with ${validationResult.errors.length} errors`,
          { errors: validationResult.errors },
        );

        throw new ConflictException({
          message: ERROR_MESSAGES.ARCHIVE_WITH_ENROLLED,
          details: validationResult.errors,
        });
      }
    }
  }

  /**
   * Execute status update transaction
   * @param id - Course ID
   * @param status - New status
   * @param course - Course object
   * @returns Updated course
   */
  private async executeStatusUpdateTransaction(
    id: string,
    status: PublishStatus,
    course: Course,
  ): Promise<Course> {
    this.logger.log(
      `Executing status update transaction for course ${id} to ${status}`,
    );

    // Prepare update data
    const updateData: Prisma.CourseUpdateInput = { status };

    // Add status-specific fields
    if (status === PublishStatus.PUBLISHED) {
      // Calculate course metrics
      const metrics = await this.calculateCourseMetrics(id);

      updateData.publishedAt = new Date();
      updateData.lastContentUpdateAt = new Date();
      updateData.durationSeconds = metrics.totalDurationSeconds;
      updateData.lessonCount = metrics.totalLessonCount;

      return this.executePublishTransaction(id, metrics);
    }

    if (
      status === PublishStatus.DRAFT &&
      course.status === PublishStatus.PUBLISHED
    ) {
      // Don't clear publishedAt as we want to maintain this historical data
      return await this.prisma.$transaction(async (tx) => {
        const updatedCourse = await tx.course.update({
          where: { id },
          data: updateData,
        });

        this.logger.log(
          `Successfully updated course ${id} status to ${status}`,
        );
        return updatedCourse;
      });
    }

    return await this.prisma.$transaction(async (tx) => {
      const updatedCourse = await tx.course.update({
        where: { id },
        data: updateData,
      });

      this.logger.log(`Successfully updated course ${id} status to ${status}`);
      return updatedCourse;
    });
  }

  /**
   * Execute publish transaction (special case with lesson updates)
   * @param id - Course ID
   * @param metrics - Course metrics
   * @returns Published course
   */
  private async executePublishTransaction(
    id: string,
    metrics: CourseMetrics,
  ): Promise<Course> {
    const { totalDurationSeconds, totalLessonCount } = metrics;

    return await this.prisma.$transaction(async (tx) => {
      const publishedCourse = await tx.course.update({
        where: { id },
        data: {
          status: PublishStatus.PUBLISHED,
          publishedAt: new Date(),
          lastContentUpdateAt: new Date(),
          durationSeconds: totalDurationSeconds,
          lessonCount: totalLessonCount,
        },
      });

      // Also publish unpublished lessons
      await tx.lesson.updateMany({
        where: {
          chapter: { courseId: id },
          status: { not: PublishStatus.PUBLISHED },
        },
        data: {
          status: PublishStatus.PUBLISHED,
          publishedAt: new Date(),
        },
      });

      this.logger.log(LOG_MESSAGES.PUBLISH_SUCCESS, id, totalLessonCount);
      return publishedCourse;
    });
  }

  /**
   * Calculate course metrics like total duration and lesson count
   * @param courseId - Course ID
   * @returns Course metrics object
   */
  private async calculateCourseMetrics(
    courseId: string,
  ): Promise<CourseMetrics> {
    const lessons = await this.prisma.lesson.findMany({
      where: {
        chapter: {
          courseId,
        },
      },
      select: {
        durationSeconds: true,
      },
    });

    const totalLessonCount = lessons.length;
    const totalDurationSeconds = lessons.reduce(
      (total, lesson) => total + (lesson.durationSeconds || 0),
      0,
    );

    return {
      totalLessonCount,
      totalDurationSeconds,
    };
  }

  /**
   * Get course with related data for status changes
   * @param id - Course ID
   * @returns Course with related data
   * @throws NotFoundException if course not found
   */
  private async getCourseForStatusChange(
    id: string,
  ): Promise<CourseWithRelations> {
    const course = await this.prisma.course.findUnique({
      where: { id, deletedAt: null },
      include: INCLUDE_OPTIONS.VALIDATION,
    });

    if (!course) {
      this.logger.error(`Course with ID '${id}' not found for status change`);
      throw new NotFoundException(
        ERROR_MESSAGES.COURSE_NOT_FOUND.replace("%s", id),
      );
    }

    return course;
  }
}
