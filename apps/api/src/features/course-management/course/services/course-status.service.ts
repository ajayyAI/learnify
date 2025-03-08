import { BaseRepository } from "@/core/repositories/base.repository";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Course, PublishStatus } from "@prisma/client";
import {
  ERROR_MESSAGES,
  INCLUDE_OPTIONS,
  LOG_MESSAGES,
} from "../constants/course.constants";
import { CourseMetrics } from "../interfaces/course.interfaces";
import { CourseValidationService } from "./course-validation.service";

/**
 * Service for handling course status changes (publish, unpublish, archive)
 */
@Injectable()
export class CourseStatusService extends BaseRepository {
  constructor(
    private prisma: PrismaService,
    private validationService: CourseValidationService,
  ) {
    super("CourseStatusService");
  }

  /**
   * Publish a course
   * @param id - Course ID
   * @returns Published course
   * @throws NotFoundException if course not found
   * @throws BadRequestException if validation fails
   * @throws ConflictException if course cannot be published
   */
  async publishCourse(id: string): Promise<Course> {
    this.logger.log(LOG_MESSAGES.PUBLISH_ATTEMPT, id);

    // Get course with all necessary related data for validation
    const course = await this.getCourseForStatusChange(id);

    // Check if already published
    if (course.status === PublishStatus.PUBLISHED) {
      this.logger.log(`Course ${id} is already published, no action needed`);
      return course;
    }

    // Check if archived
    if (course.status === PublishStatus.ARCHIVED) {
      this.logger.error(`Cannot publish archived course ${id}`);
      throw new ConflictException(ERROR_MESSAGES.PUBLISH_ARCHIVED);
    }

    // Validate course for publishing
    this.logger.log(`Validating course ${id} for publishing`);
    const validationResult =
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

    try {
      // Calculate course metrics
      this.logger.log(`Calculating metrics for course ${id}`);
      const metrics = await this.validationService.calculateCourseMetrics(id);

      // Update course and related lessons to published status
      return await this.executePublishTransaction(id, metrics);
    } catch (error) {
      this.logger.error(`Failed to publish course ${id}`, { error });
      throw new BadRequestException(
        ERROR_MESSAGES.FAILED_PUBLISH.replace(
          "%s",
          error.message || "Unknown error",
        ),
      );
    }
  }

  /**
   * Unpublish a course (set to DRAFT)
   * @param id - Course ID
   * @returns Unpublished course
   * @throws NotFoundException if course not found
   * @throws ConflictException if course cannot be unpublished
   */
  async unpublishCourse(id: string): Promise<Course> {
    this.logger.log(LOG_MESSAGES.UNPUBLISH_ATTEMPT, id);

    // Get course with active enrollments and payments for validation
    const course = await this.prisma.course.findUnique({
      where: { id, deletedAt: null },
      include: {
        enrollments: {
          where: { status: "ACTIVE" },
          take: 1,
        },
        payments: {
          where: { status: "PENDING" },
          take: 1,
        },
      },
    });

    if (!course) {
      this.logger.error(`Course with ID '${id}' not found for unpublishing`);
      throw new NotFoundException(
        ERROR_MESSAGES.COURSE_NOT_FOUND.replace("%s", id),
      );
    }

    // Check if already in draft status
    if (course.status === PublishStatus.DRAFT) {
      this.logger.log(
        `Course ${id} is already in DRAFT status, no action needed`,
      );
      return course;
    }

    // Check if archived
    if (course.status === PublishStatus.ARCHIVED) {
      this.logger.error(`Cannot unpublish archived course ${id}`);
      throw new ConflictException(ERROR_MESSAGES.UNPUBLISH_ARCHIVED);
    }

    // Validate course for unpublishing
    this.logger.log(`Validating course ${id} for unpublishing`);
    const validationResult =
      await this.validationService.validateForUnpublish(id);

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

    try {
      return await this.prisma.$transaction(async (tx) => {
        const unpublishedCourse = await tx.course.update({
          where: { id },
          data: {
            status: PublishStatus.DRAFT,
            // Don't clear publishedAt as we want to maintain this historical data
          },
        });

        this.logger.log(LOG_MESSAGES.UNPUBLISH_SUCCESS, id);
        return unpublishedCourse;
      });
    } catch (error) {
      this.logger.error(`Failed to unpublish course ${id}`, { error });
      throw new BadRequestException(
        `Failed to unpublish course: ${error.message || "Unknown error"}`,
      );
    }
  }

  /**
   * Archive a course
   * @param id - Course ID
   * @returns Archived course
   * @throws NotFoundException if course not found
   * @throws ConflictException if course cannot be archived
   */
  async archiveCourse(id: string): Promise<Course> {
    this.logger.log(LOG_MESSAGES.ARCHIVE_ATTEMPT, id);

    const course = await this.prisma.course.findUnique({
      where: { id, deletedAt: null },
    });

    if (!course) {
      this.logger.error(`Course with ID '${id}' not found for archiving`);
      throw new NotFoundException(
        ERROR_MESSAGES.COURSE_NOT_FOUND.replace("%s", id),
      );
    }

    // Check if already archived
    if (course.status === PublishStatus.ARCHIVED) {
      this.logger.log(`Course ${id} is already archived, no action needed`);
      return course;
    }

    // Validate course for archiving
    this.logger.log(`Validating course ${id} for archiving`);
    const validationResult =
      await this.validationService.validateForArchive(id);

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

    try {
      return await this.prisma.$transaction(async (tx) => {
        const archivedCourse = await tx.course.update({
          where: { id },
          data: {
            status: PublishStatus.ARCHIVED,
          },
        });

        this.logger.log(LOG_MESSAGES.ARCHIVE_SUCCESS, id);
        return archivedCourse;
      });
    } catch (error) {
      this.logger.error(`Failed to archive course ${id}`, { error });
      throw new BadRequestException(
        `Failed to archive course: ${error.message || "Unknown error"}`,
      );
    }
  }

  /**
   * Unarchive a course (set to DRAFT)
   * @param id - Course ID
   * @returns Unarchived course
   * @throws NotFoundException if course not found
   * @throws ConflictException if course is not archived
   */
  async unarchiveCourse(id: string): Promise<Course> {
    this.logger.log(LOG_MESSAGES.UNARCHIVE_ATTEMPT, id);

    const course = await this.prisma.course.findUnique({
      where: { id, deletedAt: null },
    });

    if (!course) {
      this.logger.error(
        `Course with ID '${id}' not found for restoring from archive`,
      );
      throw new NotFoundException(
        ERROR_MESSAGES.COURSE_NOT_FOUND.replace("%s", id),
      );
    }

    // Check if not archived
    if (course.status !== PublishStatus.ARCHIVED) {
      this.logger.error(
        `Cannot restore non-archived course ${id} with status ${course.status}`,
      );
      throw new ConflictException(ERROR_MESSAGES.NON_ARCHIVED_RESTORE);
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const restoredCourse = await tx.course.update({
          where: { id },
          data: {
            status: PublishStatus.DRAFT,
          },
        });

        this.logger.log(LOG_MESSAGES.UNARCHIVE_SUCCESS, id);
        return restoredCourse;
      });
    } catch (error) {
      this.logger.error(`Failed to restore course ${id} from archive`, {
        error,
      });
      throw new BadRequestException(
        `Failed to restore course: ${error.message || "Unknown error"}`,
      );
    }
  }

  /**
   * Execute publish transaction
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
   * Get course with related data for status changes
   * @param id - Course ID
   * @returns Course with related data
   * @throws NotFoundException if course not found
   */
  private async getCourseForStatusChange(id: string): Promise<Course> {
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
