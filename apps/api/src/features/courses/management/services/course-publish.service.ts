import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ContentState, Prisma } from '@prisma/client';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { CourseValidationService } from './course-validation.service';
import { CourseIncludes, CourseWithInstructors } from '../types/course.types';

@Injectable()
export class CoursePublishService {
  private readonly logger = new Logger(CoursePublishService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly validationService: CourseValidationService,
  ) {}

  /**
   * Publishes a course by updating its status and all related content
   * @param id Course ID
   * @throws BadRequestException if course validation fails
   */
  async publish(id: string): Promise<CourseWithInstructors> {
    this.logger.debug(`Publishing course ${id}`);

    try {
      const course = await this.findCourseWithId(id);
      await this.validateCourseContent(course);

      const publishedCourse = await this.executePublishTransaction(id, course);
      
      this.logger.debug(`Successfully published course ${id}`);
      return publishedCourse;

    } catch (error) {
      this.logger.error(
        `Error publishing course ${id}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Unpublishes a course by updating its status and all related content
   * @param id Course ID
   * @throws BadRequestException if course cannot be unpublished
   */
  async unpublish(id: string): Promise<CourseWithInstructors> {
    this.logger.debug(`Unpublishing course ${id}`);

    try {
      await this.validationService.validateForUnpublish(id);

      const unpublishedCourse = await this.executeUnpublishTransaction(id);
      
      this.logger.debug(`Successfully unpublished course ${id}`);
      return unpublishedCourse;

    } catch (error) {
      this.logger.error(
        `Error unpublishing course ${id}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  private async findCourseWithId(id: string) {
    const course = await this.prisma.course.findUnique({
      where: { 
        id,
        deletedAt: null,
        status: {
          not: ContentState.ARCHIVED
        }
      },
    });

    if (!course) {
      throw new BadRequestException("Course not found or is archived");
    }

    return course;
  }

  private async validateCourseContent(course: any) {
    const validationResult = await this.validationService.validateForPublish(course);
      
    if (!validationResult.isValid) {
      throw new BadRequestException({
        message: "Course cannot be published",
        errors: validationResult.errors,
      });
    }

    return validationResult;
  }

  private async executePublishTransaction(id: string, course: any) {
    return this.prisma.$transaction(async (tx) => {
      // Batch update all contents and sections
      await Promise.all([
        tx.content.updateMany({
          where: {
            section: {
              courseId: id,
            },
            isPublished: false,
          },
          data: {
            isPublished: true,
          },
        }),
        tx.section.updateMany({
          where: {
            courseId: id,
          },
          data: {
            isPublished: true,
          },
        })
      ]);

      // Update course status and metadata
      return tx.course.update({
        where: { id },
        data: {
          status: ContentState.PUBLISHED,
          publishedAt: new Date(),
          updatedAt: new Date(),
          totalDuration: course.validationResult?.metadata.totalDuration || 0,
          totalLectures: course.validationResult?.metadata.totalLectures || 0,
        },
        include: CourseIncludes,
      });
    });
  }

  private async executeUnpublishTransaction(id: string) {
    return this.prisma.$transaction(async (tx) => {
      // Check for active enrollments
      const activeEnrollments = await tx.enrollment.count({
        where: {
          courseId: id,
          isActive: true,
          completedAt: null,
        },
      });

      if (activeEnrollments > 0) {
        throw new BadRequestException('Cannot unpublish course with active enrollments');
      }

      // Batch update all contents and sections
      await Promise.all([
        tx.content.updateMany({
          where: {
            section: {
              courseId: id,
            },
            isPublished: true,
          },
          data: {
            isPublished: false,
          },
        }),
        tx.section.updateMany({
          where: {
            courseId: id,
          },
          data: {
            isPublished: false,
          },
        })
      ]);

      // Update course status
      return tx.course.update({
        where: { id },
        data: {
          status: ContentState.UNPUBLISHED,
          publishedAt: null,
          updatedAt: new Date(),
        },
        include: CourseIncludes,
      });
    });
  }
}
