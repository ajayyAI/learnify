import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { ContentType, Enrollment, Prisma, PublishStatus } from "@prisma/client";
import { PROGRESS_THRESHOLD_PERCENTAGE } from "../constants/progress-tracking.constants";

/**
 * Interface for enrollment progress calculation result
 */
export interface EnrollmentProgressResult {
  completedLessons: number;
  progressPercentage: number;
  isCompleted: boolean;
  totalWatchedSeconds: number;
  totalContentDuration: number;
  enrollment: Enrollment & {
    certificate?: { id: string } | null;
  };
}

/**
 * Service responsible for calculating enrollment progress using industry-standard methods
 */
@Injectable()
export class EnrollmentProgressCalculationService {
  private readonly logger = new Logger(
    EnrollmentProgressCalculationService.name,
  );

  constructor(private readonly prisma: PrismaService) {}
  /**
   * Calculate weighted enrollment progress based on actual watched time and content duration
   * This is the industry-standard approach used by platforms like Udemy and Coursera
   * @param enrollmentId - Enrollment ID
   * @param prismaClient - Optional Prisma client for transactions
   * @returns Weighted progress calculation results with enrollment data
   */
  async calculateWeightedEnrollmentProgress(
    enrollmentId: string,
    prismaClient?: Prisma.TransactionClient,
  ): Promise<EnrollmentProgressResult> {
    const client = prismaClient || this.prisma;

    // Get all lessons and their progress for this enrollment with certificate info
    const enrollment = await client.enrollment.findUnique({
      where: { id: enrollmentId },
      include: {
        lessonProgress: {
          select: {
            id: true,
            isCompleted: true,
            watchedSeconds: true,
            progressPercentage: true,
            completedAt: true,
            lesson: {
              select: {
                id: true,
                durationSeconds: true,
                contentType: true,
              },
            },
          },
        },
        course: {
          select: {
            chapters: {
              select: {
                lessons: {
                  where: { status: PublishStatus.PUBLISHED },
                  select: {
                    id: true,
                    durationSeconds: true,
                    contentType: true,
                  },
                },
              },
            },
          },
        },
        certificate: {
          select: { id: true },
        },
      },
    });

    if (!enrollment) {
      throw new NotFoundException("Enrollment not found");
    }

    // Calculate total lessons
    const allLessons = enrollment.course.chapters.flatMap((c) => c.lessons);
    const totalLessons = allLessons.length;

    if (totalLessons === 0) {
      return {
        completedLessons: 0,
        progressPercentage: 0,
        isCompleted: false,
        totalWatchedSeconds: 0,
        totalContentDuration: 0,
        enrollment,
      };
    }

    // Count completed lessons
    const completedLessons = enrollment.lessonProgress.filter(
      (progress) => progress.isCompleted,
    ).length;

    // Calculate total course duration (video only)
    const videoLessons = allLessons.filter(
      (lesson) => lesson.contentType === ContentType.VIDEO,
    );

    const totalVideoDuration = videoLessons.reduce(
      (sum, lesson) => sum + (lesson.durationSeconds || 0),
      0,
    );

    // Calculate total watched seconds and handle video progress
    let totalWatchedSeconds = 0;
    let effectiveVideoProgress = 0;

    // Track lessons that meet the threshold for videos
    const videoLessonsWithThresholdMet = new Set<string>();

    // Process video progress first
    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
    enrollment.lessonProgress.forEach((progress) => {
      if (progress.lesson.contentType === ContentType.VIDEO) {
        // Add to total watched seconds
        totalWatchedSeconds += progress.watchedSeconds || 0;

        // Check if this video meets the threshold for completion
        const lessonDuration = progress.lesson.durationSeconds || 0;
        if (lessonDuration > 0) {
          // For very short videos (under 30 seconds), use a more lenient threshold
          const effectiveThreshold =
            lessonDuration < 30
              ? Math.min(PROGRESS_THRESHOLD_PERCENTAGE, 70)
              : PROGRESS_THRESHOLD_PERCENTAGE;

          const watchPercentage =
            ((progress.watchedSeconds || 0) / lessonDuration) * 100;
          if (watchPercentage >= effectiveThreshold || progress.isCompleted) {
            videoLessonsWithThresholdMet.add(progress.lesson.id);
          }
        }
      }
    });

    // Calculate weighted progress for videos
    if (totalVideoDuration > 0) {
      // Base calculation on watched time
      const timeBasedProgress =
        (totalWatchedSeconds / totalVideoDuration) * 100;

      // Also consider threshold-based completion
      const thresholdBasedProgress =
        videoLessons.length > 0
          ? (videoLessonsWithThresholdMet.size / videoLessons.length) * 100
          : 0;
      // Use the higher of the two approaches
      effectiveVideoProgress = Math.min(
        Math.max(timeBasedProgress, thresholdBasedProgress),
        100,
      );
    }

    // Calculate document progress (based on completion count)
    const documentLessons = allLessons.filter(
      (lesson) => lesson.contentType === ContentType.DOCUMENT,
    );

    const completedDocuments = enrollment.lessonProgress.filter(
      (progress) =>
        progress.lesson.contentType === ContentType.DOCUMENT &&
        progress.isCompleted,
    ).length;

    let documentProgress = 0;
    if (documentLessons.length > 0) {
      documentProgress = (completedDocuments / documentLessons.length) * 100;
    }

    // Calculate overall progress (weighted by content type)
    const videoWeight = videoLessons.length / totalLessons;
    const documentWeight = documentLessons.length / totalLessons;

    const videoContribution = effectiveVideoProgress * videoWeight;
    const documentContribution = documentProgress * documentWeight;
    const weightedProgress = videoContribution + documentContribution;

    // Round to nearest integer
    const progressPercentage = Math.round(weightedProgress);

    // Check if all lessons are completed (alternative completion criteria)
    const allLessonsCompleted =
      totalLessons > 0 && completedLessons === totalLessons;

    // Course is complete when progress is 100% or all lessons are completed
    const isCompleted = progressPercentage >= 100 || allLessonsCompleted;

    // If all lessons are completed but progress isn't 100%, force it to 100%
    const finalProgressPercentage = allLessonsCompleted
      ? 100
      : Math.min(progressPercentage, 100); // Ensure we never exceed 100%

    return {
      completedLessons,
      progressPercentage: finalProgressPercentage,
      isCompleted,
      totalWatchedSeconds,
      totalContentDuration: totalVideoDuration,
      enrollment,
    };
  }

  /**
   * Determine enrollment status updates based on completion state
   * @param statusInfo - Information about enrollment status
   * @returns Status update data
   */
  determineEnrollmentStatusUpdates(statusInfo: {
    wasAlreadyCompleted: boolean;
    isNowCompleted: boolean;
    hasCertificate: boolean;
  }): {
    statusUpdate: Record<string, unknown>;
    completedAtUpdate: Record<string, unknown>;
    shouldMarkAsCompleted: boolean;
  } {
    const { wasAlreadyCompleted, isNowCompleted, hasCertificate } = statusInfo;
    const statusUpdate: Record<string, unknown> = {};
    const completedAtUpdate: Record<string, unknown> = {};
    let shouldMarkAsCompleted = false;

    // Only update status if completion state has changed
    if (!wasAlreadyCompleted && isNowCompleted) {
      // Mark as completed
      statusUpdate.status = "COMPLETED";
      completedAtUpdate.completedAt = new Date();
      shouldMarkAsCompleted = true;

      this.logger.log(
        `Enrollment marked as completed. Certificate exists: ${hasCertificate}`,
      );
    }

    return { statusUpdate, completedAtUpdate, shouldMarkAsCompleted };
  }

  /**
   * Get enrollment with progress data in a single query
   * @param enrollmentId - Enrollment ID
   * @param prismaClient - Optional Prisma client for transactions
   * @returns Enrollment with progress data
   */
  async getEnrollmentWithProgressData(
    enrollmentId: string,
    prismaClient?: Prisma.TransactionClient,
  ): Promise<Enrollment & { certificate?: { id: string } | null }> {
    const client = prismaClient || this.prisma;

    const enrollment = await client.enrollment.findUnique({
      where: { id: enrollmentId },
      include: {
        certificate: {
          select: { id: true },
        },
      },
    });

    if (!enrollment) {
      throw new NotFoundException(`Enrollment ${enrollmentId} not found`);
    }

    return enrollment;
  }
}
