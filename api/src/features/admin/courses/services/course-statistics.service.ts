import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { Injectable, Logger } from '@nestjs/common';
import { Prisma, PublishStatus } from '@prisma/client';

// Prisma transaction type
type PrismaTransaction = Prisma.TransactionClient;

/**
 * Service for managing course statistics calculations and updates
 * Handles duration, lesson count, and other aggregate statistics
 */
@Injectable()
export class CourseStatisticsService {
  private readonly logger = new Logger(CourseStatisticsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Update course statistics (duration and lesson count) based on published lessons
   * Can be used with or without a transaction
   */
  async updateCourseStatistics(
    courseId: string,
    tx?: PrismaTransaction,
  ): Promise<void> {
    this.logger.debug(`Updating statistics for course: ${courseId}`);

    const prismaClient = tx || this.prisma;

    // Aggregate published lesson statistics
    const stats = await prismaClient.lesson.aggregate({
      where: {
        chapter: {
          courseId: courseId,
        },
        status: PublishStatus.PUBLISHED,
      },
      _sum: {
        durationSeconds: true,
      },
      _count: {
        id: true,
      },
    });

    // Update course with calculated statistics
    await prismaClient.course.update({
      where: { id: courseId },
      data: {
        durationSeconds: stats._sum.durationSeconds || 0,
        lessonCount: stats._count.id || 0,
        lastContentUpdateAt: new Date(),
        updatedAt: new Date(),
      },
    });

    this.logger.debug(
      `Updated course ${courseId} statistics: ${stats._count.id} lessons, ${stats._sum.durationSeconds || 0} seconds`,
    );
  }

  /**
   * Get current course statistics without updating
   * Useful for validation or preview purposes
   */
  async getCourseStatistics(
    courseId: string,
    tx?: PrismaTransaction,
  ): Promise<{
    totalDurationSeconds: number;
    publishedLessonCount: number;
    totalLessonCount: number;
  }> {
    const prismaClient = tx || this.prisma;

    const [publishedStats, totalCount] = await Promise.all([
      prismaClient.lesson.aggregate({
        where: {
          chapter: {
            courseId: courseId,
          },
          status: PublishStatus.PUBLISHED,
        },
        _sum: {
          durationSeconds: true,
        },
        _count: {
          id: true,
        },
      }),
      prismaClient.lesson.count({
        where: {
          chapter: {
            courseId: courseId,
          },
        },
      }),
    ]);

    return {
      totalDurationSeconds: publishedStats._sum.durationSeconds || 0,
      publishedLessonCount: publishedStats._count.id || 0,
      totalLessonCount: totalCount,
    };
  }
}
