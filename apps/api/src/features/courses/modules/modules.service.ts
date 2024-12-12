import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { Module, Prisma } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { CreateModuleDto } from "./dto/create-module.dto";
import { UpdateModuleDto } from "./dto/update-module.dto";

type ModuleWithChapters = Module & {
  chapters: {
    id: number;
    title: string;
    position: number;
    duration: number;
    isPublished: boolean;
  }[];
};

@Injectable()
export class ModulesService {
  private readonly logger = new Logger(ModulesService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(courseId: string, dto: CreateModuleDto) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        // Get the current highest position for the course
        const highestPosition = await tx.module.findFirst({
          where: { courseId },
          orderBy: { position: "desc" },
          select: { position: true },
        });

        const newPosition = (highestPosition?.position || 0) + 1;

        const moduleData: Prisma.ModuleUncheckedCreateInput = {
          courseId,
          title: dto.title,
          description: dto.description,
          position: newPosition,
          isPublished: false,
          estimatedTimeMinutes: dto.estimatedTimeMinutes,
        };

        return await tx.module.create({
          data: moduleData,
          include: {
            chapters: {
              select: {
                id: true,
                title: true,
                position: true,
                duration: true,
                isPublished: true,
              },
            },
          },
        });
      });
    } catch (error) {
      this.logger.error(
        `Failed to create module: ${error.message}`,
        error.stack,
      );
      throw new BadRequestException("Failed to create module");
    }
  }

  async findAll(
    courseId: string,
  ): Promise<{ items: ModuleWithChapters[]; meta: { total: number } }> {
    try {
      const [modules, total] = await Promise.all([
        this.prisma.module.findMany({
          where: { courseId },
          orderBy: { position: "asc" },
          include: {
            chapters: {
              orderBy: { position: "asc" },
              select: {
                id: true,
                title: true,
                position: true,
                duration: true,
                isPublished: true,
              },
            },
          },
        }),
        this.prisma.module.count({
          where: { courseId },
        }),
      ]);

      return {
        items: modules,
        meta: { total },
      };
    } catch (error) {
      this.logger.error(
        `Failed to fetch modules: ${error.message}`,
        error.stack,
      );
      throw new BadRequestException("Failed to fetch modules");
    }
  }

  async findOne(
    moduleId: number,
    courseId: string,
  ): Promise<ModuleWithChapters> {
    try {
      const module = await this.prisma.module.findFirst({
        where: {
          id: moduleId,
          courseId,
        },
        include: {
          chapters: {
            orderBy: { position: "asc" },
            select: {
              id: true,
              title: true,
              position: true,
              duration: true,
              isPublished: true,
            },
          },
        },
      });

      if (!module) {
        throw new NotFoundException("Module not found");
      }

      return module;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Failed to fetch module: ${error.message}`,
        error.stack,
      );
      throw new BadRequestException("Failed to fetch module");
    }
  }

  async update(moduleId: number, courseId: string, dto: UpdateModuleDto) {
    try {
      await this.findOne(moduleId, courseId); // Verify module exists

      const moduleData: Prisma.ModuleUncheckedUpdateInput = {
        title: dto.title,
        description: dto.description,
        estimatedTimeMinutes: dto.estimatedTimeMinutes,
      };

      return await this.prisma.module.update({
        where: {
          id: moduleId,
          courseId,
        },
        data: moduleData,
        include: {
          chapters: {
            select: {
              id: true,
              title: true,
              position: true,
              duration: true,
              isPublished: true,
            },
          },
        },
      });
    } catch (error) {
      this.logger.error(
        `Failed to update module: ${error.message}`,
        error.stack,
      );
      throw new BadRequestException("Failed to update module");
    }
  }

  async remove(moduleId: number, courseId: string) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        await this.findOne(moduleId, courseId);

        // Delete the module
        await tx.module.delete({
          where: {
            id: moduleId,
            courseId,
          },
        });

        // Reorder remaining modules
        const remainingModules = await tx.module.findMany({
          where: { courseId },
          orderBy: { position: "asc" },
        });

        // Update positions in batch
        await Promise.all(
          remainingModules.map((module, index) =>
            tx.module.update({
              where: { id: module.id },
              data: { position: index + 1 },
            }),
          ),
        );
      });
    } catch (error) {
      this.logger.error(
        `Failed to remove module: ${error.message}`,
        error.stack,
      );
      throw new BadRequestException("Failed to remove module");
    }
  }

  async reorder(courseId: string, moduleIds: number[]) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        // First, temporarily set positions to negative to avoid unique constraint conflicts
        await Promise.all(
          moduleIds.map((id, index) =>
            tx.module.update({
              where: { id },
              data: { position: -(index + 1) },
            }),
          ),
        );

        // Then, set the final positions
        await Promise.all(
          moduleIds.map((id, index) =>
            tx.module.update({
              where: { id },
              data: { position: index + 1 },
            }),
          ),
        );

        return this.findAll(courseId);
      });
    } catch (error) {
      this.logger.error(
        `Failed to reorder modules: ${error.message}`,
        error.stack,
      );
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2002") {
          throw new ConflictException(
            "Position conflict while reordering modules",
          );
        }
      }
      throw new BadRequestException("Failed to reorder modules");
    }
  }

  async publish(moduleId: number, courseId: string) {
    try {
      const module = await this.findOne(moduleId, courseId);

      if (module.chapters.length === 0) {
        throw new BadRequestException(
          "Cannot publish a module without chapters",
        );
      }

      if (!module.chapters.every((chapter) => chapter.isPublished)) {
        throw new BadRequestException(
          "All chapters must be published before publishing the module",
        );
      }

      return await this.prisma.module.update({
        where: {
          id: moduleId,
          courseId,
        },
        data: { isPublished: true },
      });
    } catch (error) {
      this.logger.error(
        `Failed to publish module: ${error.message}`,
        error.stack,
      );
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException("Failed to publish module");
    }
  }

  async unpublish(moduleId: number, courseId: string) {
    try {
      await this.findOne(moduleId, courseId);

      return await this.prisma.module.update({
        where: {
          id: moduleId,
          courseId,
        },
        data: { isPublished: false },
      });
    } catch (error) {
      this.logger.error(
        `Failed to unpublish module: ${error.message}`,
        error.stack,
      );
      throw new BadRequestException("Failed to unpublish module");
    }
  }
}
