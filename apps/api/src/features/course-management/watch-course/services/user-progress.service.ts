import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { EnrollmentStatus, PublishStatus } from "@prisma/client";
import { UserProgress } from "../interfaces/watching.interface";

/**
 * Service responsible for retrieving user progress information
 */
@Injectable()
export class UserProgressService {
  private readonly logger = new Logger(UserProgressService.name);

  constructor(private readonly prisma: PrismaService) {}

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
            watchedSeconds: true,
            timeSpentSeconds: true,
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

    // Calculate total watched time across all lessons
    const totalWatchedSeconds = enrollment.lessonProgress.reduce(
      (sum, progress) => sum + (progress.watchedSeconds || 0),
      0,
    );

    // Calculate total time spent across all lessons
    const totalTimeSpentSeconds = enrollment.lessonProgress.reduce(
      (sum, progress) => sum + (progress.timeSpentSeconds || 0),
      0,
    );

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
      // Add additional analytics data
      totalWatchedSeconds,
      totalTimeSpentSeconds,
      // Calculate engagement rate (watched time / time spent)
      engagementRate:
        totalTimeSpentSeconds > 0
          ? Math.round((totalWatchedSeconds / totalTimeSpentSeconds) * 100)
          : 0,
    };
  }
}
