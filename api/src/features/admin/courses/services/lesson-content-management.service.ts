import { AssetService } from '@/features/assets/services/asset.service';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { type Prisma, PublishStatus } from '@prisma/client';
import { CourseStatisticsService } from './course-statistics.service';

/**
 * Service for managing lesson content lifecycle
 * Handles content removal, replacement, and status transitions
 */
@Injectable()
export class LessonContentManagementService {
  private readonly logger = new Logger(LessonContentManagementService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly assetService: AssetService,
    private readonly courseStatisticsService: CourseStatisticsService,
  ) {}

  /**
   * Remove video content from a lesson with proper validation and status management
   */
  async removeLessonVideoContent(lessonId: string): Promise<{
    success: boolean;
    statusChanged: boolean;
    previousStatus: PublishStatus;
    newStatus: PublishStatus;
    studentImpact: {
      enrollmentCount: number;
      progressCount: number;
    };
  }> {
    this.logger.log(`Removing video content from lesson: ${lessonId}`);

    // First, get lesson data and validate
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: {
        mediaAsset: {
          select: {
            id: true,
            status: true,
          },
        },
        chapter: {
          include: {
            course: {
              select: {
                id: true,
                status: true,
                title: true,
                enrollmentCount: true,
              },
            },
          },
        },
      },
    });

    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }

    if (!lesson.mediaAsset) {
      throw new BadRequestException('Lesson has no video content to remove');
    }

    // Check if this is the last video lesson in a published course
    if (lesson.chapter.course.status === PublishStatus.PUBLISHED) {
      const isLastVideoLesson = await this.isLastVideoLessonInCourse(
        lesson.chapter.course.id,
        lessonId,
      );

      if (isLastVideoLesson) {
        throw new BadRequestException(
          'Cannot remove video content from the last video lesson in a published course. ' +
            'This would leave students without any video content to access.',
        );
      }
    }

    // Calculate student impact
    const studentImpact = await this.calculateStudentImpact(
      this.prisma,
      lesson.chapter.course.id,
      lessonId,
    );

    const previousStatus = lesson.status;
    let newStatus = lesson.status;
    let statusChanged = false;

    // If lesson is published, set it to draft
    if (lesson.status === PublishStatus.PUBLISHED) {
      newStatus = PublishStatus.DRAFT;
      statusChanged = true;

      this.logger.log(
        `Setting lesson ${lessonId} to DRAFT due to content removal. ` +
          `Student impact: ${studentImpact.enrollmentCount} enrollments, ` +
          `${studentImpact.progressCount} progress records`,
      );
    }

    const assetIdToDelete = lesson.mediaAsset.id;

    // Update lesson and course in a fast transaction
    await this.prisma.$transaction(
      async (tx) => {
        // Update lesson - remove media asset reference and update status
        await tx.lesson.update({
          where: { id: lessonId },
          data: {
            mediaAssetId: null,
            durationSeconds: null, // Clear video duration
            content: null, // Clear video content data (playback info, etc.)
            status: newStatus,
            ...(statusChanged && { publishedAt: null }),
            updatedAt: new Date(),
          },
        });

        // Update course statistics if status changed (affects lesson count and duration)
        if (statusChanged) {
          await this.courseStatisticsService.updateCourseStatistics(
            lesson.chapter.course.id,
            tx,
          );
        }
      },
      {
        maxWait: 5000, // 5 seconds max wait
        timeout: 10000, // 10 seconds timeout
      },
    );

    // Delete the asset
    try {
      await this.assetService.deleteAsset(assetIdToDelete);
      this.logger.log(`Successfully deleted asset ${assetIdToDelete}`);
    } catch (error) {
      this.logger.error(
        `Failed to delete asset ${assetIdToDelete}: ${error.message}`,
      );
      // Don't fail the entire operation if asset deletion fails
      // The lesson has already been updated successfully
    }

    this.logger.log(
      `Successfully removed video content from lesson ${lessonId}. ` +
        `Status changed: ${statusChanged} (${previousStatus} -> ${newStatus})`,
    );

    return {
      success: true,
      statusChanged,
      previousStatus,
      newStatus,
      studentImpact,
    };
  }

  /**
   * Get lesson content removal impact preview
   */
  async getContentRemovalImpact(lessonId: string): Promise<{
    canRemove: boolean;
    willChangeStatus: boolean;
    currentStatus: PublishStatus;
    targetStatus: PublishStatus;
    studentImpact: {
      enrollmentCount: number;
      progressCount: number;
    };
    warnings: string[];
  }> {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: {
        mediaAsset: {
          select: { id: true },
        },
        chapter: {
          include: {
            course: {
              select: {
                id: true,
                status: true,
                enrollmentCount: true,
              },
            },
          },
        },
      },
    });

    if (!lesson) {
      throw new NotFoundException('Lesson not found');
    }

    if (!lesson.mediaAsset) {
      return {
        canRemove: false,
        willChangeStatus: false,
        currentStatus: lesson.status,
        targetStatus: lesson.status,
        studentImpact: { enrollmentCount: 0, progressCount: 0 },
        warnings: ['Lesson has no video content to remove'],
      };
    }

    // Check if this is the last video lesson in a published course
    if (lesson.chapter.course.status === PublishStatus.PUBLISHED) {
      const isLastVideoLesson = await this.isLastVideoLessonInCourse(
        lesson.chapter.course.id,
        lessonId,
      );

      if (isLastVideoLesson) {
        return {
          canRemove: false,
          willChangeStatus: false,
          currentStatus: lesson.status,
          targetStatus: lesson.status,
          studentImpact: { enrollmentCount: 0, progressCount: 0 },
          warnings: [
            'Cannot remove video content from the last video lesson in a published course',
            'This would leave students without any video content to access',
          ],
        };
      }
    }

    const studentImpact = await this.calculateStudentImpact(
      this.prisma,
      lesson.chapter.course.id,
      lessonId,
    );

    const willChangeStatus = lesson.status === PublishStatus.PUBLISHED;
    const targetStatus = willChangeStatus ? PublishStatus.DRAFT : lesson.status;

    const warnings: string[] = [];

    if (willChangeStatus) {
      warnings.push(
        'Lesson will be set to DRAFT status and students will lose access immediately',
      );
    }

    if (studentImpact.enrollmentCount > 0) {
      warnings.push(
        `${studentImpact.enrollmentCount} students are enrolled in this course`,
      );
    }

    if (studentImpact.progressCount > 0) {
      warnings.push(
        `${studentImpact.progressCount} students have progress on this lesson`,
      );
    }

    return {
      canRemove: true,
      willChangeStatus,
      currentStatus: lesson.status,
      targetStatus,
      studentImpact,
      warnings,
    };
  }

  /**
   * Check if a lesson is the last video lesson in a course
   */
  private async isLastVideoLessonInCourse(
    courseId: string,
    lessonId: string,
  ): Promise<boolean> {
    // Count total video lessons with media assets in the course
    const totalVideoLessons = await this.prisma.lesson.count({
      where: {
        chapter: {
          courseId,
        },
        contentType: 'VIDEO',
        mediaAssetId: {
          not: null,
        },
        status: PublishStatus.PUBLISHED,
      },
    });

    // If there's only one video lesson and it's the current lesson, it's the last one
    if (totalVideoLessons === 1) {
      const currentLesson = await this.prisma.lesson.findUnique({
        where: {
          id: lessonId,
        },
        select: {
          contentType: true,
          mediaAssetId: true,
          status: true,
        },
      });

      return (
        currentLesson?.contentType === 'VIDEO' &&
        currentLesson?.mediaAssetId !== null &&
        currentLesson?.status === PublishStatus.PUBLISHED
      );
    }

    return false;
  }

  /**
   * Calculate student impact for content changes
   */
  private async calculateStudentImpact(
    prismaClient: PrismaService | Prisma.TransactionClient,
    courseId: string,
    lessonId: string,
  ): Promise<{
    enrollmentCount: number;
    progressCount: number;
  }> {
    const [enrollmentCount, progressCount] = await Promise.all([
      prismaClient.enrollment.count({
        where: {
          courseId,
          status: 'ACTIVE',
        },
      }),
      prismaClient.lessonProgress.count({
        where: {
          lessonId,
        },
      }),
    ]);

    return {
      enrollmentCount,
      progressCount,
    };
  }
}
