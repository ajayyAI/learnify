import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { ContentType, Prisma, PublishStatus } from "@prisma/client";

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
   * @returns Weighted progress calculation results
   */
  async calculateWeightedEnrollmentProgress(
    enrollmentId: string,
    prismaClient?: Prisma.TransactionClient,
  ): Promise<{
    completedLessons: number;
    progressPercentage: number;
    isCompleted: boolean;
    totalWatchedSeconds: number;
    totalContentDuration: number;
  }> {
    const client = prismaClient || this.prisma;

    // Get all lessons and their progress for this enrollment
    const enrollment = await client.enrollment.findUnique({
      where: { id: enrollmentId },
      include: {
        lessonProgress: {
          select: {
            isCompleted: true,
            watchedSeconds: true,
            progressPercentage: true,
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
      };
    }

    // Count completed lessons
    const completedLessons = enrollment.lessonProgress.filter(
      (progress) => progress.isCompleted,
    ).length;

    // Calculate total course duration (video only)
    const videoLessons = allLessons.filter(
      (lesson) =>
        lesson.contentType === ContentType.VIDEO && lesson.durationSeconds,
    );

    const totalVideoDuration = videoLessons.reduce(
      (sum, lesson) => sum + (lesson.durationSeconds || 0),
      0,
    );

    // Calculate total watched seconds
    const totalWatchedSeconds = enrollment.lessonProgress.reduce(
      (sum, progress) => {
        // Only count video lessons for duration-based calculation
        if (progress.lesson.contentType === ContentType.VIDEO) {
          return sum + (progress.watchedSeconds || 0);
        }
        return sum;
      },
      0,
    );

    // Calculate weighted progress for videos
    let weightedVideoProgress = 0;
    if (totalVideoDuration > 0) {
      weightedVideoProgress = (totalWatchedSeconds / totalVideoDuration) * 100;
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

    const weightedProgress =
      weightedVideoProgress * videoWeight + documentProgress * documentWeight;

    // Round to nearest integer
    const progressPercentage = Math.round(weightedProgress);

    // Course is complete when progress is 100%
    const isCompleted = progressPercentage >= 100;

    return {
      completedLessons,
      progressPercentage,
      isCompleted,
      totalWatchedSeconds,
      totalContentDuration: totalVideoDuration,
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
    const { wasAlreadyCompleted, isNowCompleted } = statusInfo;
    const statusUpdate: Record<string, unknown> = {};
    const completedAtUpdate: Record<string, unknown> = {};
    let shouldMarkAsCompleted = false;

    // Only update status if completion state has changed
    if (!wasAlreadyCompleted && isNowCompleted) {
      // Mark as completed
      statusUpdate.status = "COMPLETED";
      completedAtUpdate.completedAt = new Date();
      shouldMarkAsCompleted = true;
    }

    return { statusUpdate, completedAtUpdate, shouldMarkAsCompleted };
  }
}
