import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { Prisma, UserRole } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { TUser } from "src/shared/types/user.types";
import { ModuleWithChapters } from "../types/module.types";

@Injectable()
export class ModuleValidationService {
  private readonly logger = new Logger(ModuleValidationService.name);

  constructor(private readonly prisma: PrismaService) {}

  async validateCourseAndPermission(courseId: string, user: TUser) {
    const course = await this.prisma.course.findFirst({
      where: {
        id: courseId,
        deletedAt: null,
      },
    });

    if (!course) {
      this.logger.warn(`Course ${courseId} not found`);
      throw new NotFoundException("Course not found");
    }

    const isAuthorized =
      course.instructorId === user.id || user.role === UserRole.ADMIN;

    if (!isAuthorized) {
      throw new ForbiddenException(
        "You do not have permission to modify this course",
      );
    }

    return course;
  }

  async validateModuleExists(
    moduleId: number,
    courseId: string,
    includeChapters = false,
  ): Promise<ModuleWithChapters> {
    const module = await this.prisma.module.findFirst({
      where: {
        id: moduleId,
        courseId,
        deletedAt: null,
      },
      include: {
        course: true,
        ...(includeChapters && {
          chapters: {
            where: {
              deletedAt: null,
            },
            orderBy: { position: Prisma.SortOrder.asc },
          },
        }),
      },
    });

    if (!module) {
      this.logger.warn(`Module ${moduleId} not found in course ${courseId}`);
      throw new NotFoundException("Module not found");
    }

    return module;
  }

  validateModulePermission(module: ModuleWithChapters, user: TUser) {
    const isAuthorized =
      module.course?.instructorId === user.id || user.role === UserRole.ADMIN;

    if (!isAuthorized) {
      this.logger.warn(
        `User ${user.id} attempted to modify module ${module.id} without permission`,
      );
      throw new ForbiddenException(
        "You do not have permission to modify this module",
      );
    }
  }

  validatePublishRequirements(module: ModuleWithChapters) {
    const errors: string[] = [];

    if (module.chapters?.length === 0) {
      errors.push("At least one chapter is required to publish a module");
    }

    if (errors.length > 0) {
      throw new BadRequestException(
        "Module does not meet publishing requirements",
        { cause: errors },
      );
    }
  }
}
