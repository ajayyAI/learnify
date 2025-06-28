import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { AssetStatus, ContentType, PublishStatus } from '@prisma/client';

/**
 * Service for managing lesson publishing status in published courses
 */
@Injectable()
export class LessonPublishingService {
  private readonly logger = new Logger(LessonPublishingService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Publish a lesson in a published course
   * @param lessonId - Lesson ID to publish
   * @returns Updated lesson
   */
  async publishLesson(lessonId: string) {
    this.logger.log(`Publishing lesson: ${lessonId}`);

    return await this.prisma.$transaction(async (tx) => {
      // Get lesson with course info
      const lesson = await tx.lesson.findUnique({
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
            },
          },
        },
      });

      if (!lesson) {
        throw new NotFoundException('Lesson not found');
      }

      // Validate course is published
      if (lesson.chapter.course.status !== PublishStatus.PUBLISHED) {
        throw new BadRequestException(
          'Can only publish individual lessons in published courses',
        );
      }

      // Validate lesson is ready for publishing
      this.validateLessonReadyForPublishing(lesson);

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

      // Update course metadata
      await tx.course.update({
        where: { id: lesson.chapter.course.id },
        data: {
          lastContentUpdateAt: new Date(),
          updatedAt: new Date(),
        },
      });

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
      // Get lesson with course info
      const lesson = await tx.lesson.findUnique({
        where: { id: lessonId },
        include: {
          chapter: {
            include: {
              course: {
                select: {
                  id: true,
                  status: true,
                },
              },
            },
          },
        },
      });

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

      // Update course metadata
      await tx.course.update({
        where: { id: lesson.chapter.course.id },
        data: {
          lastContentUpdateAt: new Date(),
          updatedAt: new Date(),
        },
      });

      this.logger.log(`Successfully unpublished lesson: ${lessonId}`);
      return updatedLesson;
    });
  }

  /**
   * Validate lesson is ready for publishing
   */
  // biome-ignore lint/suspicious/noExplicitAny: <explanation>
  private validateLessonReadyForPublishing(lesson: any) {
    // Check if already published
    if (lesson.status === PublishStatus.PUBLISHED) {
      throw new BadRequestException('Lesson is already published');
    }

    // For video lessons, check if media asset is ready
    if (lesson.contentType === ContentType.VIDEO) {
      if (!lesson.mediaAsset) {
        throw new BadRequestException(
          'Video lesson must have media content before publishing',
        );
      }

      if (lesson.mediaAsset.status !== AssetStatus.READY) {
        throw new BadRequestException(
          'Video content is still processing. Please wait before publishing.',
        );
      }
    }

    // For document lessons, check if content exists
    if (
      lesson.contentType === ContentType.DOCUMENT &&
      (!lesson.content || !lesson.content.body)
    ) {
      throw new BadRequestException(
        'Document lesson must have content before publishing',
      );
    }
  }
}
