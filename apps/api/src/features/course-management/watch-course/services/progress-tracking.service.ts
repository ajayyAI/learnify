import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable, Logger } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import {
  UpdateLessonProgressRequest,
  UpdateLessonProgressResponse,
  UserProgress,
} from "../interfaces/watching.interface";
import { CertificateHandlingService } from "./certificate-handling.service";
import { EnrollmentProgressCalculationService } from "./enrollment-progress-calculation.service";
import { LessonAccessService } from "./lesson-access.service";
import { LessonProgressValidationService } from "./lesson-progress-validation.service";
import { UserProgressService } from "./user-progress.service";

/**
 * Service responsible for tracking and updating lesson and course progress
 * Refactored to use specialized services for better separation of concerns
 */
@Injectable()
export class ProgressTrackingService {
  private readonly logger = new Logger(ProgressTrackingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly lessonProgressValidation: LessonProgressValidationService,
    private readonly enrollmentProgressCalculation: EnrollmentProgressCalculationService,
    private readonly certificateHandling: CertificateHandlingService,
    private readonly lessonAccess: LessonAccessService,
    private readonly userProgress: UserProgressService,
  ) {}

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
    // Verify lesson access and get enrollment
    const { enrollment } = await this.lessonAccess.verifyLessonAccess(
      lessonId,
      userId,
    );

    // Get lesson details including duration
    const lesson = await this.lessonAccess.getLessonDetails(lessonId);

    // Validate progress data with industry-standard checks
    const validatedData = this.lessonProgressValidation.validateProgressData(
      data,
      lesson.durationSeconds || undefined,
      lesson.contentType,
    );

    // Use a transaction to ensure data consistency
    return this.prisma.$transaction(async (prismaClient) => {
      // Find existing progress
      const existingProgress = await prismaClient.lessonProgress.findUnique({
        where: {
          enrollmentId_lessonId: {
            lessonId: lessonId,
            enrollmentId: enrollment.id,
          },
        },
      });

      // Prepare update data with separate create and update objects
      const { create: createData, update: updateData } =
        this.lessonProgressValidation.prepareProgressUpdateData(
          validatedData,
          !existingProgress, // isNew flag
        );

      // Update or create progress record
      const updatedProgress = await prismaClient.lessonProgress.upsert({
        where: {
          enrollmentId_lessonId: {
            lessonId: lessonId,
            enrollmentId: enrollment.id,
          },
        },
        create: {
          lessonId: lessonId,
          enrollmentId: enrollment.id,
          userId: userId, // Required by Prisma schema
          isCompleted: false,
          lastPositionSeconds: 0,
          progressPercentage: 0,
          timeSpentSeconds: 0,
          watchedSeconds: 0,
          ...createData, // Use the create-specific data
        },
        update: updateData, // Use the update-specific data
      });

      // Update enrollment progress
      await this.updateEnrollmentProgress(
        enrollment.id,
        lessonId,
        prismaClient,
      );

      // Format response
      return {
        id: updatedProgress.id,
        isCompleted: updatedProgress.isCompleted,
        progressPercentage: updatedProgress.progressPercentage,
        lastPositionSeconds: updatedProgress.lastPositionSeconds,
        timeSpentSeconds: updatedProgress.timeSpentSeconds,
        watchedSeconds: updatedProgress.watchedSeconds,
        updatedAt: updatedProgress.updatedAt.toISOString(),
        completedAt: updatedProgress.completedAt?.toISOString() || null,
      };
    });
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
    const client = prismaClient || this.prisma;

    try {
      // Get enrollment to check current status
      const enrollment = await client.enrollment.findUnique({
        where: { id: enrollmentId },
        select: {
          id: true,
          status: true,
          progressPercentage: true,
          certificate: {
            select: { id: true },
          },
        },
      });

      if (!enrollment) {
        this.logger.warn(
          `Enrollment ${enrollmentId} not found for progress update`,
        );
        return;
      }

      // Store current state for comparison
      const wasAlreadyCompleted = enrollment.progressPercentage === 100;
      const hasCertificate = !!enrollment.certificate;

      // Calculate new progress using weighted method
      const { progressPercentage, isCompleted } =
        await this.enrollmentProgressCalculation.calculateWeightedEnrollmentProgress(
          enrollmentId,
          client,
        );

      // Determine status updates
      const { statusUpdate, completedAtUpdate, shouldMarkAsCompleted } =
        this.enrollmentProgressCalculation.determineEnrollmentStatusUpdates({
          wasAlreadyCompleted,
          isNowCompleted: isCompleted,
          hasCertificate,
        });

      // Update enrollment with new progress and last accessed lesson
      await client.enrollment.update({
        where: { id: enrollmentId },
        data: {
          progressPercentage,
          lastAccessedAt: new Date(),
          ...(currentLessonId && { lastLessonId: currentLessonId }),
          ...statusUpdate,
          ...completedAtUpdate,
        },
      });

      // If enrollment is newly completed, check for certificate issuance
      if (shouldMarkAsCompleted && !hasCertificate) {
        // Use async certificate issuance to avoid blocking the response
        if (prismaClient) {
          // If in a transaction, issue certificate directly
          await this.certificateHandling.checkAndIssueCertificate(
            enrollmentId,
            prismaClient,
          );
        } else {
          // Otherwise, issue certificate asynchronously
          this.certificateHandling.checkAndIssueCertificateAsync(enrollmentId);
        }
      }
    } catch (error) {
      this.logger.error(
        `Error updating enrollment progress for ${enrollmentId}: ${error.message}`,
        error.stack,
      );
      throw error;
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
    return await this.userProgress.getUserProgress(courseId, userId);
  }
}
