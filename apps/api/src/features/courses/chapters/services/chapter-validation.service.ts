import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma, UserRole } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { TUser } from "src/shared/types/user.types";

@Injectable()
export class ChapterValidationService {
  constructor(private readonly prisma: PrismaService) {}

  async validateModuleOwnership(
    moduleId: number,
    user: TUser,
    courseId?: string,
    tx: Prisma.TransactionClient = this.prisma,
  ) {
    const module = await tx.module.findFirst({
      where: {
        id: moduleId,
        courseId: courseId,
        deletedAt: null,
      },
      include: { course: true },
    });

    if (!module) {
      throw new NotFoundException(
        `Module with ID ${moduleId} not found${courseId ? ` in course ${courseId}` : ""}`,
      );
    }

    const isAuthorized =
      module.course.instructorId === user.id || user.role === UserRole.ADMIN;

    if (!isAuthorized) {
      throw new ForbiddenException(
        "You do not have permission to modify this module",
      );
    }

    return module;
  }

  async validateChapterAccess(
    chapterId: number,
    moduleId: number,
    user: TUser,
    tx: Prisma.TransactionClient = this.prisma,
  ) {
    const chapter = await tx.chapter.findUnique({
      where: {
        id: chapterId,
        moduleId,
        deletedAt: null,
      },
      include: { module: { include: { course: true } } },
    });

    if (!chapter) {
      throw new NotFoundException(
        `Chapter with ID ${chapterId} not found in module ${moduleId}`,
      );
    }

    const isAuthorized =
      chapter.module.course.instructorId === user.id ||
      user.role === UserRole.ADMIN;

    if (!isAuthorized) {
      throw new ForbiddenException(
        "You do not have permission to modify this chapter",
      );
    }

    return chapter;
  }
}
