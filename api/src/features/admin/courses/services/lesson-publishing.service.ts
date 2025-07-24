import { ValidationResult } from '@/core/types';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, PublishStatus } from '@prisma/client';
import { CourseStatisticsService } from './course-statistics.service';
import { LessonValidationService } from './lesson-validation.service';

// Prisma transaction type
type PrismaTransaction = Prisma.TransactionClient;

// Lesson with relations type for publishing operations
type LessonWithRelations = Prisma.LessonGetPayload<{
  include: {
    chapter: {
      include: {
        course: {
          select: {
            id: true;
            status: true;
            title: true;
          };
        };
      };
    };
    mediaAsset: {
      select: {
        id: true;
        status: true;
        muxPlaybackId: true;
        duration: true;
        fileName: true;
        mimeType: true;
      };
    };
    resources: {
      include: {
        asset: {
          select: {
            id: true;
            fileName: true;
            mimeType: true;
            objectKey: true;
            status: true;
          };
        };
      };
    };
  };
}>;

/**
 * Service for managing lesson publishing operations with transactions
 */
@Injectable()
export class LessonPublishingService {
  private readonly logger = new Logger(LessonPublishingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly lessonValidationService: LessonValidationService,
    private readonly courseStatisticsService: CourseStatisticsService,
  ) {}

  /**
   * Publish a lesson in a published course
   * @param lessonId - Lesson ID to publish
   * @returns Updated lesson
   */
  async publishLesson(lessonId: string) {
    this.logger.log(`Publishing lesson: ${lessonId}`);

    return await this.prisma.$transaction(async (tx) => {
      // Get lesson with comprehensive relations
      const lesson = await this.getLessonWithRelations(lessonId, tx);

      if (!lesson) {
        throw new NotFoundException('Lesson not found');
      }

      // Validate course is published
      if (lesson.chapter.course.status !== PublishStatus.PUBLISHED) {
        throw new BadRequestException(
          'Can only publish individual lessons in published courses',
        );
      }

      // Validate lesson using validation service
      const validation =
        await this.lessonValidationService.validateLesson(lessonId);

      if (!validation.isValid) {
        throw new BadRequestException({
          message: 'Lesson validation failed',
          errors: validation.errors,
          warnings: validation.warnings,
        });
      }

      // Additional business rule validation within transaction
      await this.validateBusinessRules(lesson, tx);

      // Update lesson status
      const updatedLesson = await tx.lesson.update({
        where: { id: lessonId },
        data: {
          status: PublishStatus.PUBLISHED,
          publishedAt: new Date(),
          updatedAt: new Date(),
        },
        include: {
          chapter: true,
          mediaAsset: {
            select: {
              id: true,
              fileName: true,
              mimeType: true,
              muxPlaybackId: true,
              duration: true,
            },
          },
          resources: {
            include: {
              asset: {
                select: {
                  id: true,
                  fileName: true,
                  mimeType: true,
                  objectKey: true,
                },
              },
            },
          },
        },
      });

      // Update course statistics (duration, lesson count, and metadata)
      await this.courseStatisticsService.updateCourseStatistics(
        lesson.chapter.course.id,
        tx,
      );

      this.logger.log(`Successfully published lesson: ${lessonId}`);
      return updatedLesson;
    });
  }

  /**
   * Unpublish a lesson (set to draft)
   * @param lessonId - Lesson ID to unpublish
   * @returns Updated lesson
   */
  async unpublishLesson(lessonId: string) {
    this.logger.log(`Unpublishing lesson: ${lessonId}`);

    return await this.prisma.$transaction(async (tx) => {
      // Get lesson with comprehensive relations
      const lesson = await this.getLessonWithRelations(lessonId, tx);

      if (!lesson) {
        throw new NotFoundException('Lesson not found');
      }

      // Check if lesson has student progress
      const progressCount = await tx.lessonProgress.count({
        where: {
          lessonId,
          isCompleted: true,
        },
      });

      if (progressCount > 0) {
        throw new BadRequestException(
          'Cannot unpublish lesson that students have completed. ' +
            'This would affect their progress tracking.',
        );
      }

      // Update lesson status
      const updatedLesson = await tx.lesson.update({
        where: { id: lessonId },
        data: {
          status: PublishStatus.DRAFT,
          publishedAt: null,
          updatedAt: new Date(),
        },
        include: {
          chapter: true,
          mediaAsset: {
            select: {
              id: true,
              fileName: true,
              mimeType: true,
              muxPlaybackId: true,
              duration: true,
            },
          },
          resources: {
            include: {
              asset: {
                select: {
                  id: true,
                  fileName: true,
                  mimeType: true,
                  objectKey: true,
                },
              },
            },
          },
        },
      });

      // Update course statistics (duration, lesson count, and metadata)
      await this.courseStatisticsService.updateCourseStatistics(
        lesson.chapter.course.id,
        tx,
      );

      this.logger.log(`Successfully unpublished lesson: ${lessonId}`);
      return updatedLesson;
    });
  }

  /**
   * Validate business rules that require transaction context
   */
  private async validateBusinessRules(
    lesson: LessonWithRelations,
    tx: PrismaTransaction,
  ): Promise<void> {
    // Check if lesson has student progress
    const progressCount = await tx.lessonProgress.count({
      where: {
        lessonId: lesson.id,
      },
    });

    if (progressCount > 0) {
      this.logger.warn(
        `Lesson ${lesson.id} has ${progressCount} student progress record(s). Changes may affect student experience.`,
      );
    }

    // Validate free preview settings
    if (lesson.isFreePreview) {
      const freePreviewCount = await tx.lesson.count({
        where: {
          chapter: {
            courseId: lesson.chapter.course.id,
          },
          isFreePreview: true,
          status: PublishStatus.PUBLISHED,
        },
      });

      if (freePreviewCount >= 3) {
        this.logger.warn(
          `Course ${lesson.chapter.course.id} already has ${freePreviewCount} free preview lessons.`,
        );
      }
    }
  }

  /**
   * Get lesson with all necessary relations for publishing operations
   */
  private async getLessonWithRelations(
    lessonId: string,
    tx: PrismaTransaction,
  ): Promise<LessonWithRelations | null> {
    return await tx.lesson.findUnique({
      where: { id: lessonId },
      include: {
        chapter: {
          include: {
            course: {
              select: {
                id: true,
                status: true,
                title: true,
              },
            },
          },
        },
        mediaAsset: {
          select: {
            id: true,
            status: true,
            muxPlaybackId: true,
            duration: true,
            fileName: true,
            mimeType: true,
          },
        },
        resources: {
          include: {
            asset: {
              select: {
                id: true,
                fileName: true,
                mimeType: true,
                objectKey: true,
                status: true,
              },
            },
          },
        },
      },
    });
  }

  /**
   * Validate lesson without publishing (for pre-publish checks)
   */
  async validateLesson(lessonId: string): Promise<ValidationResult> {
    return await this.lessonValidationService.validateLesson(lessonId);
  }
}
