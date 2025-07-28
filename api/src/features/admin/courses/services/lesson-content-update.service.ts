import { getReadingMetrics } from '@/core/utils/reading-metrics.util';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { LessonDocumentContentBatchUpdateDto } from '../dto/lesson-document-content.dto';
import { CourseStatisticsService } from './course-statistics.service';

@Injectable()
export class LessonContentUpdateService {
  private readonly logger = new Logger(LessonContentUpdateService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly courseStatisticsService: CourseStatisticsService,
  ) {}
  /**
   * Batch update multiple lessons' document content in a single transaction
   */
  async updateMultipleLessonDocumentContents(
    courseId: string,
    input: { lessons: LessonDocumentContentBatchUpdateDto['lessons'] },
  ) {
    if (input.lessons.length === 0) return { success: true };

    await this.prisma.$transaction(async (tx) => {
      // Validate all lessons first
      const lessonIds = input.lessons.map((l) => l.lessonId);
      const lessons = await tx.lesson.findMany({
        where: { id: { in: lessonIds }, chapter: { courseId } },
        select: { id: true, contentType: true, status: true },
      });

      if (lessons.length !== lessonIds.length) {
        throw new NotFoundException('One or more lessons not found');
      }

      // Ensure all are DOCUMENT type and not archived
      lessons.forEach((l) => {
        if (l.contentType !== 'DOCUMENT') {
          throw new BadRequestException('Non-DOCUMENT lesson in batch');
        }
        if (l.status === 'ARCHIVED') {
          throw new BadRequestException('Cannot edit an archived lesson');
        }
      });

      // Map for quick lookup
      const payloadMap = new Map(input.lessons.map((l) => [l.lessonId, l]));

      // Update each lesson
      for (const lesson of lessons) {
        const payload = payloadMap.get(lesson.id) as (typeof input.lessons)[0];

        const { wordCount, minutes: estimatedReadTime } = getReadingMetrics(
          payload.body,
        );

        const content = {
          contentType: 'DOCUMENT',
          body: payload.body,
          format: payload.format || 'html',
          wordCount,
          estimatedReadTime,
        };

        await tx.lesson.update({
          where: { id: lesson.id },
          data: {
            content,
            durationSeconds: Math.round(estimatedReadTime * 60), // Convert minutes to seconds
            updatedAt: new Date(),
          },
        });
      }

      // Update course statistics since lesson durations may have changed
      await this.courseStatisticsService.updateCourseStatistics(courseId, tx);
    });

    this.logger.log(
      `Updated content for ${input.lessons.length} lessons in course ${courseId}`,
    );
    return { success: true };
  }
}
