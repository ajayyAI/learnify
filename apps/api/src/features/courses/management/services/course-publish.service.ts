import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { ContentState } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import {
  CourseIncludes,
  CourseWithInstructors,
  ValidationResult,
} from "../types/course.types";
import { CourseValidationService } from "./course-validation.service";

interface CourseWithValidation extends CourseWithInstructors {
  validationResult?: ValidationResult;
}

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
      const validationResult = await this.validateCourseContent(course);

      const publishedCourse = await this.executePublishTransaction(id, {
        ...course,
        validationResult,
      });

      this.logger.debug(`Successfully published course ${id}`);
      return publishedCourse;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      this.logger.error(
        `Error publishing course ${id}: ${error.message}`,
        error.stack,
      );
      throw new BadRequestException(
        "Failed to publish course. Please try again later.",
      );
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

  private async findCourseWithId(id: string): Promise<CourseWithInstructors> {
    const course = await this.prisma.course.findUnique({
      where: {
        id,
        deletedAt: null,
        status: {
          not: ContentState.ARCHIVED,
        },
      },
      include: CourseIncludes,
    });

    if (!course) {
      throw new BadRequestException(`Course with ID ${id} not found`);
    }

    return course;
  }

  private async validateCourseContent(
    course: CourseWithInstructors,
  ): Promise<ValidationResult> {
    const validationResult = await this.validationService.validateForPublish(
      course.id,
    );

    if (!validationResult.isValid) {
      throw new BadRequestException({
        message: "Course cannot be published",
        errors: validationResult.errors,
      });
    }

    return validationResult;
  }

  private executePublishTransaction(
    id: string,
    course: CourseWithValidation,
  ): Promise<CourseWithInstructors> {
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
        }),
      ]);

      // Update course status and metadata
      return tx.course.update({
        where: { id },
        data: {
          status: ContentState.PUBLISHED,
          publishedAt: new Date(),
          updatedAt: new Date(),
          totalDuration: course.validationResult?.metadata?.totalDuration || 0,
          totalLectures: course.validationResult?.metadata?.totalLectures || 0,
        },
        include: CourseIncludes,
      });
    });
  }

  private executeUnpublishTransaction(
    id: string,
  ): Promise<CourseWithInstructors> {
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
        throw new BadRequestException(
          "Cannot unpublish course with active enrollments",
        );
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
        }),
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
