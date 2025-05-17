import { CertificateService } from "@/features/certificate/certificate.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import {
  Enrollment,
  EnrollmentStatus,
  Prisma,
  PublishStatus,
} from "@prisma/client";
import {
  UpdateLessonProgressRequest,
  UpdateLessonProgressResponse,
  UserProgress,
} from "../interfaces/watching.interface";

/**
 * Service responsible for tracking and updating lesson and course progress
 */
@Injectable()
export class ProgressTrackingService {
  private readonly logger = new Logger(ProgressTrackingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly certificateService: CertificateService,
  ) {}

  /**
   * Validate progress data to ensure it meets requirements
   * @param data - Progress data to validate
   * @returns Validated progress data
   */
  private validateProgressData(
    data: UpdateLessonProgressRequest,
  ): UpdateLessonProgressRequest {
    const validated: UpdateLessonProgressRequest = {};

    // Validate isCompleted (boolean)
    if (data.isCompleted !== undefined) {
      validated.isCompleted = Boolean(data.isCompleted);
    }

    // Validate lastPositionSeconds (non-negative integer)
    if (data.lastPositionSeconds !== undefined) {
      validated.lastPositionSeconds = Math.max(
        0,
        Math.round(Number(data.lastPositionSeconds)),
      );
    }

    // Validate progressPercentage (0-100)
    if (data.progressPercentage !== undefined) {
      validated.progressPercentage = Math.max(
        0,
        Math.min(100, Math.round(Number(data.progressPercentage))),
      );
    }

    // Validate timeSpentSeconds (non-negative integer)
    if (data.timeSpentSeconds !== undefined) {
      validated.timeSpentSeconds = Math.max(
        0,
        Math.round(Number(data.timeSpentSeconds)),
      );
    }

    // Validate watchedSeconds (non-negative integer)
    if (data.watchedSeconds !== undefined) {
      validated.watchedSeconds = Math.max(
        0,
        Math.round(Number(data.watchedSeconds)),
      );
    }

    return validated;
  }

  /**
   * Find lesson and verify course access
   * @param lessonId - Lesson ID
   * @param userId - User ID
   * @returns Course ID and enrollment
   */
  private async verifyLessonAccess(
    lessonId: string,
    userId: string,
  ): Promise<{ courseId: string; enrollment: Enrollment }> {
    // Find the lesson and its course
    let courseId: string;

    try {
      // This query is optimized to only select the fields we need
      const lesson = await this.prisma.lesson.findUnique({
        where: { id: lessonId },
        select: {
          id: true,
          chapter: {
            select: {
              courseId: true,
            },
          },
        },
      });

      if (!lesson) {
        this.logger.warn(`Lesson not found: ${lessonId}`);
        throw new NotFoundException("Lesson not found");
      }

      courseId = lesson.chapter.courseId;
    } catch (error) {
      this.logger.error(
        `Error finding lesson ${lessonId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }

    // Check if user is enrolled in the course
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
      this.logger.warn(
        `User ${userId} attempted to update progress for lesson ${lessonId} but is not enrolled in course ${courseId}`,
      );
      throw new UnauthorizedException("User is not enrolled in this course");
    }

    return { courseId, enrollment };
  }

  /**
   * Prepare update data for lesson progress
   * @param data - Validated progress data
   * @param isNew - Whether this is a new record
   * @returns Update data object
   */
  private prepareProgressUpdateData(
    data: UpdateLessonProgressRequest,
    isNew = false,
  ): Record<string, unknown> {
    const updateData: Record<string, unknown> = {};

    if (data.isCompleted !== undefined) {
      updateData.isCompleted = data.isCompleted;
      if (data.isCompleted) {
        updateData.completedAt = new Date();
      } else if (!isNew) {
        // Only set completedAt to null if updating an existing record and explicitly setting isCompleted to false
        updateData.completedAt = null;
      }
    }

    if (data.lastPositionSeconds !== undefined) {
      updateData.lastPositionSeconds = data.lastPositionSeconds;
    }

    if (data.progressPercentage !== undefined) {
      updateData.progressPercentage = data.progressPercentage;
    }

    // For timeSpentSeconds and watchedSeconds, we use increment for updates
    // but direct values for new records
    if (data.timeSpentSeconds !== undefined) {
      if (isNew) {
        updateData.timeSpentSeconds = data.timeSpentSeconds;
      } else {
        updateData.timeSpentSeconds = { increment: data.timeSpentSeconds };
      }
    }

    if (data.watchedSeconds !== undefined) {
      if (isNew) {
        updateData.watchedSeconds = data.watchedSeconds;
      } else {
        updateData.watchedSeconds = { increment: data.watchedSeconds };
      }
    }

    return updateData;
  }

  /**
   * Update lesson progress
   * @param lessonId - Lesson ID
   * @param userId - User ID
   * @param data - Progress data
   * @returns Updated progress
   */
  async updateLessonProgress(
    lessonId: string,
    userId: string,
    data: UpdateLessonProgressRequest,
  ): Promise<UpdateLessonProgressResponse> {
    // Validate input data
    const validatedData = this.validateProgressData(data);

    // Verify lesson access and get enrollment
    const { enrollment } = await this.verifyLessonAccess(lessonId, userId);

    try {
      // Use a transaction to ensure atomic updates
      return await this.prisma.$transaction(async (tx) => {
        // Check if progress record already exists
        const existingProgress = await tx.lessonProgress.findUnique({
          where: {
            enrollmentId_lessonId: {
              enrollmentId: enrollment.id,
              lessonId,
            },
          },
          select: { id: true },
        });

        const isNew = !existingProgress;

        // Prepare update data
        const updateData = this.prepareProgressUpdateData(validatedData, isNew);

        // Create data with defaults for new records
        const createData = {
          enrollmentId: enrollment.id,
          lessonId,
          userId,
          isCompleted: validatedData.isCompleted ?? false,
          lastPositionSeconds: validatedData.lastPositionSeconds || 0,
          progressPercentage: validatedData.progressPercentage || 0,
          timeSpentSeconds: validatedData.timeSpentSeconds || 0,
          watchedSeconds: validatedData.watchedSeconds || 0,
          ...(validatedData.isCompleted ? { completedAt: new Date() } : {}),
        };

        // Update or create lesson progress with optimized data
        const progress = await tx.lessonProgress.upsert({
          where: {
            enrollmentId_lessonId: {
              enrollmentId: enrollment.id,
              lessonId,
            },
          },
          update: updateData,
          create: createData,
          select: {
            id: true,
            isCompleted: true,
            progressPercentage: true,
            lastPositionSeconds: true,
            timeSpentSeconds: true,
            watchedSeconds: true,
            updatedAt: true,
            completedAt: true,
          },
        });

        // Update enrollment progress within the same transaction
        await this.updateEnrollmentProgress(enrollment.id, lessonId, tx);

        return {
          id: progress.id,
          isCompleted: progress.isCompleted,
          progressPercentage: progress.progressPercentage,
          lastPositionSeconds: progress.lastPositionSeconds,
          timeSpentSeconds: progress.timeSpentSeconds,
          watchedSeconds: progress.watchedSeconds,
          updatedAt: progress.updatedAt.toISOString(),
          completedAt: progress.completedAt?.toISOString() || null,
        };
      });
    } catch (error) {
      this.logger.error(
        `Error updating progress for lesson ${lessonId}, user ${userId}: ${error.message}`,
        error.stack,
      );

      // Provide more specific error messages based on error type
      if (
        error instanceof NotFoundException ||
        error instanceof UnauthorizedException
      ) {
        throw error; // Re-throw already handled errors
      }
      if (error.code === "P2002") {
        // Prisma unique constraint violation
        throw new ForbiddenException(
          "Concurrent update detected. Please try again.",
        );
      }
      throw new Error(`Failed to update lesson progress: ${error.message}`);
    }
  }

  /**
   * Calculate enrollment progress based on completed lessons
   * @param enrollment - Enrollment data with lesson progress
   * @param totalLessons - Total number of lessons in the course
   * @returns Progress calculation results
   */
  private calculateEnrollmentProgress(
    enrollment: { lessonProgress: { isCompleted: boolean }[] },
    totalLessons: number,
  ): {
    completedLessons: number;
    progressPercentage: number;
    isCompleted: boolean;
  } {
    if (totalLessons === 0) {
      return { completedLessons: 0, progressPercentage: 0, isCompleted: false };
    }

    // Calculate completed lessons
    const completedLessons = enrollment.lessonProgress.filter(
      (progress) => progress.isCompleted,
    ).length;

    // Calculate progress percentage (rounded to nearest integer)
    const progressPercentage = Math.round(
      (completedLessons / totalLessons) * 100,
    );

    // Determine if course is completed (100% progress)
    const isCompleted = progressPercentage === 100;

    return { completedLessons, progressPercentage, isCompleted };
  }

  /**
   * Determine enrollment status updates based on completion state
   * @param wasAlreadyCompleted - Whether enrollment was already marked as completed
   * @param isNowCompleted - Whether enrollment should now be marked as completed
   * @param hasCertificate - Whether a certificate has been issued
   * @returns Status and completedAt updates
   */
  private determineEnrollmentStatusUpdates({
    wasAlreadyCompleted,
    isNowCompleted,
    hasCertificate,
  }: {
    wasAlreadyCompleted: boolean;
    isNowCompleted: boolean;
    hasCertificate: boolean;
  }): {
    statusUpdate: Record<string, unknown>;
    completedAtUpdate: Record<string, unknown>;
    shouldMarkAsCompleted: boolean;
  } {
    // Determine if we should mark as completed or reactivate
    const shouldMarkAsCompleted = isNowCompleted && !wasAlreadyCompleted;
    const shouldReactivate =
      wasAlreadyCompleted && !isNowCompleted && !hasCertificate;

    // If there's a certificate, we'll track the new progress percentage but won't change completion status
    const statusUpdate = hasCertificate
      ? {} // Don't change status if certificate exists
      : {
          status: isNowCompleted
            ? EnrollmentStatus.COMPLETED
            : EnrollmentStatus.ACTIVE,
        };

    const completedAtUpdate = hasCertificate
      ? {} // Don't change completedAt if certificate exists
      : shouldMarkAsCompleted
        ? { completedAt: new Date() }
        : shouldReactivate
          ? { completedAt: null }
          : {};

    return { statusUpdate, completedAtUpdate, shouldMarkAsCompleted };
  }

  /**
   * Update enrollment progress based on lesson progress
   * @param enrollmentId - Enrollment ID
   * @param currentLessonId - Current lesson ID being accessed
   * @param prismaClient - Optional Prisma client for transactions
   */
  async updateEnrollmentProgress(
    enrollmentId: string,
    currentLessonId?: string,
    prismaClient?: Prisma.TransactionClient,
  ): Promise<void> {
    // Use provided transaction client or default prisma client
    const prisma = prismaClient || this.prisma;

    try {
      // Get enrollment with course and lesson progress in a single query
      const enrollment = await prisma.enrollment.findUnique({
        where: { id: enrollmentId },
        select: {
          id: true,
          courseId: true,
          userId: true,
          status: true,
          completedAt: true,
          lessonProgress: {
            select: {
              lessonId: true,
              isCompleted: true,
            },
          },
        },
      });

      if (!enrollment) {
        this.logger.warn(`Enrollment not found for id: ${enrollmentId}`);
        return;
      }

      // Get total lesson count for the course (only published lessons)
      const totalLessons = await prisma.lesson.count({
        where: {
          chapter: {
            courseId: enrollment.courseId,
          },
          status: PublishStatus.PUBLISHED,
        },
      });

      if (totalLessons === 0) return;

      // Calculate progress
      const { progressPercentage, isCompleted } =
        this.calculateEnrollmentProgress(enrollment, totalLessons);

      // Check if enrollment was already completed
      const wasAlreadyCompleted = enrollment.completedAt !== null;

      // Check if certificate exists
      const certificate = await prisma.certificate.findFirst({
        where: { enrollmentId: enrollment.id },
        select: { id: true },
      });
      const hasCertificate = !!certificate;

      // Determine status updates
      const { statusUpdate, completedAtUpdate, shouldMarkAsCompleted } =
        this.determineEnrollmentStatusUpdates({
          wasAlreadyCompleted,
          isNowCompleted: isCompleted,
          hasCertificate,
        });

      // Prepare update data - only include fields that need to be updated
      const updateData = {
        progressPercentage,
        lastAccessedAt: new Date(),
        ...(currentLessonId ? { lastLessonId: currentLessonId } : {}),
        ...statusUpdate,
        ...completedAtUpdate,
      };

      // Update enrollment with optimized data
      await prisma.enrollment.update({
        where: { id: enrollmentId },
        data: updateData,
      });

      // Add a log entry if we're preserving completion status due to certificate
      if (wasAlreadyCompleted && !isCompleted && hasCertificate) {
        this.logger.log(
          `Preserving COMPLETED status for enrollment ${enrollmentId} despite progress change because certificate exists`,
        );
      }

      // If course is newly completed and we're not in a transaction, issue certificate
      // If we're in a transaction, we'll handle certificate issuance after the transaction completes
      if (shouldMarkAsCompleted && !prismaClient) {
        await this.checkAndIssueCertificateAsync(enrollmentId);
      }
    } catch (error) {
      this.logger.error(
        `Error updating enrollment progress for ${enrollmentId}: ${error.message}`,
        error.stack,
      );
      // If we're in a transaction, let the error propagate
      // Otherwise, log but don't throw to prevent breaking the progress update
      if (prismaClient) {
        throw error;
      }
    }
  }

  /**
   * Asynchronously check and issue certificate without blocking the main flow
   * @param enrollmentId - Enrollment ID
   */
  private checkAndIssueCertificateAsync(enrollmentId: string) {
    // Use setTimeout to make this non-blocking
    setTimeout(async () => {
      try {
        await this.checkAndIssueCertificate(enrollmentId);
      } catch (error) {
        this.logger.error(
          `Async certificate issuance failed for enrollment ${enrollmentId}: ${error.message}`,
          error.stack,
        );
      }
    }, 0);
  }

  /**
   * Check if a certificate should be issued and issue it if needed
   * @param enrollmentId - Enrollment ID
   * @returns Promise that resolves when certificate check is complete
   * @throws Error if certificate issuance fails
   */
  private async checkAndIssueCertificate(enrollmentId: string): Promise<void> {
    // First check if a certificate already exists to avoid unnecessary processing
    const existingCertificate = await this.prisma.certificate.findFirst({
      where: { enrollmentId },
      select: { id: true },
    });

    if (existingCertificate) {
      this.logger.debug(
        `Certificate already exists for enrollment ${enrollmentId}`,
      );
      return;
    }

    try {
      // Get enrollment details to verify eligibility
      const enrollment = await this.prisma.enrollment.findUnique({
        where: { id: enrollmentId },
        select: {
          id: true,
          userId: true,
          courseId: true,
          status: true,
          progressPercentage: true,
        },
      });

      if (!enrollment) {
        throw new NotFoundException(`Enrollment ${enrollmentId} not found`);
      }

      // Double-check that enrollment is eligible for certificate
      if (
        enrollment.status !== EnrollmentStatus.COMPLETED ||
        enrollment.progressPercentage < 100
      ) {
        this.logger.warn(
          `Certificate requested for incomplete enrollment ${enrollmentId} ` +
            `(status: ${enrollment.status}, progress: ${enrollment.progressPercentage}%)`,
        );
        return; // Don't issue certificate for incomplete enrollments
      }

      // Use the certificate service to issue the certificate
      // This avoids duplicating logic and ensures consistent certificate generation
      await this.certificateService.checkAndIssueCertificate(enrollmentId);

      this.logger.log(
        `Certificate successfully issued for enrollment ${enrollmentId}`,
      );
    } catch (error) {
      this.logger.error(
        `Error issuing certificate for enrollment ${enrollmentId}: ${error.message}`,
        error.stack,
      );

      // Rethrow the error with a more specific message
      // This will be caught by the calling method (checkAndIssueCertificateAsync)
      throw new Error(`Certificate issuance failed: ${error.message}`);
    }
  }

  /**
   * Get user progress for a course
   * @param courseId - Course ID
   * @param userId - User ID
   * @returns User progress information
   */
  async getUserProgress(
    courseId: string,
    userId: string,
  ): Promise<UserProgress> {
    // Check if user is enrolled in the course
    const enrollment = await this.prisma.enrollment.findFirst({
      where: {
        userId,
        courseId,
        status: {
          in: [EnrollmentStatus.ACTIVE, EnrollmentStatus.COMPLETED],
        },
      },
      select: {
        id: true,
        progressPercentage: true,
        lastLessonId: true,
        enrolledAt: true,
        completedAt: true,
        expiresAt: true,
        lastAccessedAt: true,
        lessonProgress: {
          select: {
            isCompleted: true,
          },
        },
      },
    });

    if (!enrollment) {
      throw new NotFoundException("User is not enrolled in this course");
    }

    // Get total lesson count for the course
    const totalLessons = await this.prisma.lesson.count({
      where: {
        chapter: {
          courseId,
        },
        status: PublishStatus.PUBLISHED,
      },
    });

    // Calculate completed lessons
    const completedLessons = enrollment.lessonProgress.filter(
      (progress) => progress.isCompleted,
    ).length;

    return {
      enrollmentId: enrollment.id,
      courseId,
      completedLessons,
      totalLessons,
      progressPercentage: enrollment.progressPercentage,
      lastAccessedAt: enrollment.lastAccessedAt.toISOString(),
      lastLessonId: enrollment.lastLessonId,
      enrolledAt: enrollment.enrolledAt.toISOString(),
      completedAt: enrollment.completedAt?.toISOString() || null,
      expiresAt: enrollment.expiresAt?.toISOString() || null,
    };
  }
}
