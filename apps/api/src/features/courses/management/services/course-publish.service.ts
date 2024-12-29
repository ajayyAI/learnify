import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
} from "@nestjs/common";
import { CourseStatus, UserRole } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { TUser } from "src/shared/types/user.types";
import { CourseValidationService } from "./course-validation.service";

@Injectable()
export class CoursePublishService {
  private readonly logger = new Logger(CoursePublishService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly validationService: CourseValidationService,
  ) {}

  async publish(id: string, user: TUser) {
    this.logger.log(`Publishing course ${id} by instructor ${user.id}`);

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

      const isAuthorized =
        course.instructorId === user.id || user.role === UserRole.ADMIN;

      if (!isAuthorized) {
        throw new ForbiddenException(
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

  async unpublish(id: string, user: TUser) {
    this.logger.log(`Unpublishing course ${id} by instructor ${user.id}`);

    try {
      await this.validationService.validateCourseExists(id, user);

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
