import { serializeCourse } from '@/core/utils/bigint-serialization.util';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PublishStatus } from '@prisma/client';
import { CourseValidationResult } from '../types/publishing.types';
import { CourseStatisticsService } from './course-statistics.service';
import { CourseTransformationService } from './course-transformation.service';
import { CourseValidationService } from './course-validation.service';
import { LessonValidationService } from './lesson-validation.service';

/**
 * Production-ready service for managing course publishing operations
 * Includes comprehensive validation, asset status checks, and business rule enforcement
 */
@Injectable()
export class CoursePublishingService {
  private logger = new Logger(CoursePublishingService.name);
  constructor(
    private prisma: PrismaService,
    private courseTransformationService: CourseTransformationService,
    private courseValidationService: CourseValidationService,
    private lessonValidationService: LessonValidationService,
    private courseStatisticsService: CourseStatisticsService,
  ) {}

  /**
   * Publish a course after comprehensive validation
   */
  async publishCourse(courseId: string) {
    this.logger.debug(`Publishing course ${courseId}`);

    const course = await this.getCourseWithRelations(courseId);
    const validation =
      await this.courseValidationService.validateCourseForPublishing(course);

    if (!validation.isValid) {
      throw new BadRequestException({
        message: 'Course validation failed',
        errors: validation.errors,
        warnings: validation.warnings,
      });
    }

    await this.prisma.course.update({
      where: { id: courseId },
      data: {
        status: PublishStatus.PUBLISHED,
        publishedAt: new Date(),
        lastContentUpdateAt: new Date(),
      },
    });

    await this.autoPublishReadyLessons(courseId);
    await this.courseStatisticsService.updateCourseStatistics(courseId);

    const updatedCourse = await this.getCourseWithRelations(courseId);
    const transformedCourse =
      await this.courseTransformationService.transformCourseToResponse(
        updatedCourse,
      );

    this.logger.debug(`Course ${courseId} published successfully`);

    return {
      course: serializeCourse(transformedCourse),
      validation,
    };
  }

  /**
   * Auto-publish lessons that pass comprehensive validation
   */
  private async autoPublishReadyLessons(courseId: string): Promise<void> {
    const lessons = await this.prisma.lesson.findMany({
      where: {
        chapter: {
          courseId: courseId,
        },
        status: PublishStatus.DRAFT,
      },
      select: {
        id: true,
        title: true,
      },
    });

    const lessonsToPublish: string[] = [];

    for (const lesson of lessons) {
      try {
        // Use the lesson validation service
        const validation = await this.lessonValidationService.validateLesson(
          lesson.id,
        );
        if (validation.isValid) {
          lessonsToPublish.push(lesson.id);
        }
      } catch (error) {
        // Skip lessons that fail validation
        this.logger.warn(
          `Skipping lesson ${lesson.id} due to validation error: ${error}`,
        );
      }
    }

    if (lessonsToPublish.length > 0) {
      await this.prisma.lesson.updateMany({
        where: {
          id: { in: lessonsToPublish },
        },
        data: {
          status: PublishStatus.PUBLISHED,
          publishedAt: new Date(),
        },
      });

      this.logger.debug(
        `Auto-published ${lessonsToPublish.length} lessons for course ${courseId}`,
      );
    }
  }

  /**
   * Get course with all necessary relations for validation
   */
  private async getCourseWithRelations(courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId, deletedAt: null },
      include: {
        category: true,
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            bio: true,
            headline: true,
          },
        },
        thumbnail: true,
        promoVideo: true,
        chapters: {
          include: {
            lessons: {
              include: {
                mediaAsset: true,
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
            },
          },
        },
        instructors: {
          include: {
            instructor: true,
          },
        },
      },
    });

    if (!course) {
      throw new NotFoundException(`Course with ID '${courseId}' not found`);
    }

    return course;
  }

  /**
   * Validate course without publishing (for pre-publish checks)
   */
  async validateCourse(courseId: string): Promise<CourseValidationResult> {
    const course = await this.getCourseWithRelations(courseId);
    return this.courseValidationService.validateCourseForPublishing(course);
  }

  /**
   * Unpublish a course (set back to draft) and all its lessons
   */
  async unpublishCourse(courseId: string) {
    this.logger.debug(`Unpublishing course ${courseId}`);

    return await this.prisma.$transaction(async (tx) => {
      // Get course with enrollment count and lesson progress
      const course = await tx.course.findUnique({
        where: { id: courseId, deletedAt: null },
        include: {
          _count: {
            select: {
              enrollments: true,
            },
          },
        },
      });

      if (!course) {
        throw new NotFoundException(`Course with ID '${courseId}' not found`);
      }

      if (course._count.enrollments > 0) {
        throw new BadRequestException(
          'Cannot unpublish a course that has active enrollments',
        );
      }

      // Check if any lessons have completed progress
      const completedLessonProgress = await tx.lessonProgress.count({
        where: {
          lesson: {
            chapter: {
              courseId: courseId,
            },
          },
          isCompleted: true,
        },
      });

      if (completedLessonProgress > 0) {
        throw new BadRequestException(
          'Cannot unpublish course with lessons that students have completed. ' +
            'This would affect their progress tracking.',
        );
      }

      // Unpublish all published lessons in the course
      const unpublishedLessons = await tx.lesson.updateMany({
        where: {
          chapter: {
            courseId: courseId,
          },
          status: PublishStatus.PUBLISHED,
        },
        data: {
          status: PublishStatus.DRAFT,
          publishedAt: null,
          updatedAt: new Date(),
        },
      });

      // Unpublish the course
      const updatedCourse = await tx.course.update({
        where: { id: courseId },
        data: {
          status: PublishStatus.DRAFT,
          publishedAt: null,
          lastContentUpdateAt: new Date(),
          updatedAt: new Date(),
        },
      });

      this.logger.debug(
        `Course ${courseId} and ${unpublishedLessons.count} lessons unpublished successfully`,
      );

      return updatedCourse;
    });
  }
}
