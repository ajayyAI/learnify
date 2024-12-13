import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { CreateModuleDto } from "./dto/create-module.dto";
import { UpdateModuleDto } from "./dto/update-module.dto";

@Injectable()
export class ModulesService {
  private readonly logger = new Logger(ModulesService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(courseId: string, userId: string, dto: CreateModuleDto) {
    // Verify course exists, is not deleted, and user has permission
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

    if (course.instructorId !== userId) {
      this.logger.warn(
        `User ${userId} attempted to create module in course ${courseId} without permission`,
      );
      throw new ForbiddenException(
        "You do not have permission to create modules in this course",
      );
    }

    try {
      // Get the highest position for ordering among non-deleted modules
      const highestPosition = await this.prisma.module.findFirst({
        where: {
          courseId,
          deletedAt: null,
        },
        orderBy: { position: "desc" },
        select: { position: true },
      });

      const newPosition = (highestPosition?.position || 0) + 1;

      // Create the module
      const moduleData: Prisma.ModuleUncheckedCreateInput = {
        courseId,
        title: dto.title.trim(),
        description: dto.description?.trim(),
        position: newPosition,
        isPublished: false,
        isPreview: false,
      };

      const module = await this.prisma.module.create({
        data: moduleData,
        include: {
          chapters: true,
          _count: {
            select: {
              chapters: true,
            },
          },
        },
      });

      this.logger.log(
        `Module ${module.id} created successfully for course ${courseId}`,
      );
      return module;
    } catch (error) {
      this.logger.error(
        `Error creating module for course ${courseId}: ${error.message}`,
      );
      throw new BadRequestException("Failed to create module");
    }
  }

  async findAll(courseId: string) {
    try {
      const modules = await this.prisma.module.findMany({
        where: {
          courseId,
          deletedAt: null,
        },
        include: {
          chapters: {
            where: { deletedAt: null },
            orderBy: { position: "asc" },
          },
        },
        orderBy: { position: "asc" },
      });

      return modules;
    } catch (error) {
      this.logger.error(
        `Error fetching modules for course ${courseId}: ${error.message}`,
      );
      throw new BadRequestException("Failed to fetch modules");
    }
  }

  async findOne(moduleId: number, courseId: string) {
    const module = await this.prisma.module.findFirst({
      where: {
        id: moduleId,
        courseId,
        deletedAt: null,
      },
      include: {
        chapters: {
          where: { deletedAt: null },
          orderBy: { position: "asc" },
        },
      },
    });

    if (!module) {
      this.logger.warn(`Module ${moduleId} not found in course ${courseId}`);
      throw new NotFoundException("Module not found");
    }

    return module;
  }

  async update(
    moduleId: number,
    courseId: string,
    userId: string,
    dto: UpdateModuleDto,
  ) {
    // Verify module exists and user has permission
    const module = await this.prisma.module.findFirst({
      where: {
        id: moduleId,
        courseId,
        deletedAt: null,
      },
      include: {
        course: true,
      },
    });

    if (!module) {
      this.logger.warn(`Module ${moduleId} not found in course ${courseId}`);
      throw new NotFoundException("Module not found");
    }

    if (module.course.instructorId !== userId) {
      this.logger.warn(
        `User ${userId} attempted to update module ${moduleId} without permission`,
      );
      throw new ForbiddenException(
        "You do not have permission to update this module",
      );
    }

    try {
      const updatedModule = await this.prisma.module.update({
        where: { id: moduleId },
        data: dto,
      });

      this.logger.log(`Module ${moduleId} updated successfully`);
      return updatedModule;
    } catch (error) {
      this.logger.error(`Error updating module ${moduleId}: ${error.message}`);
      throw new BadRequestException("Failed to update module");
    }
  }

  async remove(moduleId: number, courseId: string, userId: string) {
    try {
      // Verify module exists and user has permission in a single query
      const module = await this.prisma.module.findUnique({
        where: {
          id: moduleId,
          courseId,
          deletedAt: null,
        },
        include: {
          course: {
            select: { instructorId: true },
          },
          chapters: {
            where: { deletedAt: null },
            select: { id: true },
          },
        },
      });

      // Combined permission and existence check
      if (!module) {
        this.logger.warn(`Module ${moduleId} not found in course ${courseId}`);
        throw new NotFoundException("Module not found or already deleted");
      }

      if (module.course.instructorId !== userId) {
        this.logger.warn(
          `User ${userId} attempted to delete module ${moduleId} without permission`,
        );
        throw new ForbiddenException(
          "You do not have permission to delete this module",
        );
      }

      // Use transaction for atomic operations
      return this.prisma.$transaction(async (tx) => {
        const now = new Date();
        const currentPosition = module.position;

        // Soft delete associated chapters first
        if (module.chapters.length > 0) {
          await tx.chapter.updateMany({
            where: {
              moduleId,
              deletedAt: null,
            },
            data: { deletedAt: now },
          });
        }

        // Soft delete the module and set position to null
        const deletedModule = await tx.module.update({
          where: { id: moduleId },
          data: {
            deletedAt: now,
            position: null, // Explicitly set position to null
          },
        });

        // After deletion, shift down positions of subsequent modules
        await tx.module.updateMany({
          where: {
            courseId,
            position: { gt: currentPosition },
            deletedAt: null,
          },
          data: {
            position: { decrement: 1 },
          },
        });

        this.logger.log(
          `Module ${moduleId} soft deleted. Chapters deleted: ${module.chapters.length}`,
        );

        return deletedModule;
      });
    } catch (error) {
      this.logger.error(
        `Error deleting module ${moduleId}: ${error.message}`,
        error.stack,
      );
      throw new BadRequestException("Failed to delete module");
    }
  }

  async reorder(moduleIds: number[], courseId: string, userId: string) {
    // Verify course exists and user has permission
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

    if (course.instructorId !== userId) {
      this.logger.warn(
        `User ${userId} attempted to reorder modules in course ${courseId} without permission`,
      );
      throw new ForbiddenException(
        "You do not have permission to modify this course",
      );
    }

    // Get all modules for the course to ensure proper positioning
    const allModules = await this.prisma.module.findMany({
      where: {
        courseId,
        deletedAt: null,
      },
      orderBy: { position: "asc" },
      select: { id: true, position: true },
    });

    // Verify all provided moduleIds exist in the course
    const moduleSet = new Set(moduleIds);
    const existingIds = new Set(allModules.map((m) => m.id));
    const invalidIds = [...moduleSet].filter((id) => !existingIds.has(id));

    if (invalidIds.length > 0) {
      this.logger.warn(
        `Invalid module IDs provided for course ${courseId}: ${invalidIds.join(", ")}`,
      );
      throw new BadRequestException("Invalid module IDs provided");
    }

    try {
      // Start a transaction to ensure data consistency
      return await this.prisma.$transaction(async (tx) => {
        // Step 1: Temporarily set positions to null to avoid unique constraint conflicts
        await tx.module.updateMany({
          where: {
            courseId,
            deletedAt: null,
          },
          data: { position: null },
        });

        // Step 2: Calculate new positions for all modules
        const modulePositions = new Map<number, number>();
        let position = 1;

        // First, assign positions to the modules being reordered
        for (const moduleId of moduleIds) {
          modulePositions.set(moduleId, position++);
        }

        // Then, assign positions to remaining modules that weren't in the reorder list
        for (const module of allModules) {
          if (!modulePositions.has(module.id)) {
            modulePositions.set(module.id, position++);
          }
        }

        // Step 3: Update all modules with their new positions
        const updates = Array.from(modulePositions.entries()).map(
          ([id, position]) =>
            tx.module.update({
              where: { id },
              data: {
                position,
                updatedAt: new Date(),
              },
            }),
        );

        await Promise.all(updates);

        // Return the updated modules in their new order
        return await tx.module.findMany({
          where: {
            courseId,
            deletedAt: null,
          },
          orderBy: { position: "asc" },
          include: {
            chapters: {
              where: { deletedAt: null },
              orderBy: { position: "asc" },
            },
          },
        });
      });
    } catch (error) {
      this.logger.error(
        `Error reordering modules: ${error.message}`,
        error.stack,
      );
      throw new BadRequestException("Failed to reorder modules");
    }
  }

  async publish(moduleId: number, courseId: string, userId: string) {
    // Verify module exists and user has permission
    const module = await this.prisma.module.findFirst({
      where: {
        id: moduleId,
        courseId,
        deletedAt: null,
      },
      include: {
        course: true,
        chapters: {
          where: { deletedAt: null },
        },
      },
    });

    if (!module) {
      this.logger.warn(`Module ${moduleId} not found in course ${courseId}`);
      throw new NotFoundException("Module not found");
    }

    if (module.course.instructorId !== userId) {
      this.logger.warn(
        `User ${userId} attempted to publish module ${moduleId} without permission`,
      );
      throw new ForbiddenException(
        "You do not have permission to publish this module",
      );
    }

    // Check if all chapters are published
    const hasUnpublishedChapters = module.chapters.some(
      (chapter) => !chapter.isPublished,
    );

    if (hasUnpublishedChapters) {
      this.logger.warn(
        `Cannot publish module ${moduleId} with unpublished chapters`,
      );
      throw new BadRequestException(
        "Cannot publish module with unpublished chapters",
      );
    }

    try {
      const publishedModule = await this.prisma.module.update({
        where: { id: moduleId },
        data: { isPublished: true },
      });

      this.logger.log(`Module ${moduleId} published successfully`);
      return publishedModule;
    } catch (error) {
      this.logger.error(
        `Error publishing module ${moduleId}: ${error.message}`,
      );
      throw new BadRequestException("Failed to publish module");
    }
  }

  async unpublish(moduleId: number, courseId: string, userId: string) {
    // Verify module exists and user has permission
    const module = await this.prisma.module.findFirst({
      where: {
        id: moduleId,
        courseId,
        deletedAt: null,
      },
      include: {
        course: true,
      },
    });

    if (!module) {
      this.logger.warn(`Module ${moduleId} not found in course ${courseId}`);
      throw new NotFoundException("Module not found");
    }

    if (module.course.instructorId !== userId) {
      this.logger.warn(
        `User ${userId} attempted to unpublish module ${moduleId} without permission`,
      );
      throw new ForbiddenException(
        "You do not have permission to unpublish this module",
      );
    }

    try {
      const unpublishedModule = await this.prisma.module.update({
        where: { id: moduleId },
        data: { isPublished: false },
      });

      this.logger.log(`Module ${moduleId} unpublished successfully`);
      return unpublishedModule;
    } catch (error) {
      this.logger.error(
        `Error unpublishing module ${moduleId}: ${error.message}`,
      );
      throw new BadRequestException("Failed to unpublish module");
    }
  }
}
