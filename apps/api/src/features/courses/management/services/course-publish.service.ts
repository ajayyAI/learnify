import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { CourseStatus } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { CourseValidationService } from "./course-validation.service";

@Injectable()
export class CoursePublishService {
  private readonly logger = new Logger(CoursePublishService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly validationService: CourseValidationService,
  ) {}

  async publish(id: string, instructorId: string) {
    this.logger.log(`Publishing course ${id} by instructor ${instructorId}`);

    try {
      const course = await this.prisma.course.findUnique({
        where: { id },
        include: {
          modules: {
            where: { deletedAt: null },
            include: {
              chapters: {
                where: { deletedAt: null },
              },
            },
          },
        },
      });

      if (!course) {
        throw new BadRequestException("Course not found");
      }

      if (course.instructorId !== instructorId) {
        throw new BadRequestException(
          "You are not authorized to publish this course",
        );
      }

      const errors: string[] = [];
      this.validationService.validatePrice(course, errors);
      this.validationService.validateMedia(course, errors);
      this.validationService.validateModules(course, errors);

      if (errors.length > 0) {
        throw new BadRequestException(errors);
      }

      const publishedCourse = await this.prisma.course.update({
        where: { id },
        data: { status: CourseStatus.PUBLISHED },
      });

      this.logger.log(`Successfully published course ${id}`);
      return publishedCourse;
    } catch (error) {
      this.logger.error(
        `Error publishing course ${id}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async unpublish(id: string, instructorId: string) {
    this.logger.log(`Unpublishing course ${id} by instructor ${instructorId}`);

    try {
      await this.validationService.validateCourseExists(id, instructorId);

      const unpublishedCourse = await this.prisma.course.update({
        where: { id },
        data: { status: CourseStatus.DRAFT },
      });

      this.logger.log(`Successfully unpublished course ${id}`);
      return unpublishedCourse;
    } catch (error) {
      this.logger.error(
        `Error unpublishing course ${id}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}
