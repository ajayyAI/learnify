import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";

@Injectable()
export class ChapterValidationService {
  constructor(private readonly prisma: PrismaService) {}

  async validateModuleOwnership(
    moduleId: number,
    userId: string,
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

    if (module.course.instructorId !== userId) {
      throw new ForbiddenException(
        "You do not have permission to modify this module",
      );
    }

    return module;
  }

  async validateChapterAccess(
    chapterId: number,
    moduleId: number,
    userId: string,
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

    if (chapter.module.course.instructorId !== userId) {
      throw new ForbiddenException(
        "You do not have permission to modify this chapter",
      );
    }

    return chapter;
  }
}
