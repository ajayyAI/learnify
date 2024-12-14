import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { CreateModuleDto } from "../dto/create-module.dto";
import { UpdateModuleDto } from "../dto/update-module.dto";

@Injectable()
export class ModuleUpdateService {
  private readonly logger = new Logger(ModuleUpdateService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(courseId: string, dto: CreateModuleDto) {
    try {
      const highestPosition = await this.prisma.module.findFirst({
        where: {
          courseId,
          deletedAt: null,
        },
        orderBy: { position: "desc" },
        select: { position: true },
      });

      const newPosition = (highestPosition?.position || 0) + 1;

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

  async update(moduleId: number, dto: UpdateModuleDto) {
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

  async remove(
    moduleId: number,
    courseId: string,
    currentModulePosition: number,
  ) {
    try {
      const now = new Date();
      await this.prisma.$transaction([
        // Soft delete all chapters in the module
        this.prisma.chapter.updateMany({
          where: { moduleId, deletedAt: null },
          data: { deletedAt: now },
        }),

        // Soft delete the module
        this.prisma.module.update({
          where: { id: moduleId, courseId },
          data: { deletedAt: now, position: null },
        }),

        // After deletion, shift down positions of subsequent modules
        this.prisma.module.updateMany({
          where: {
            courseId,
            position: { gt: currentModulePosition },
            deletedAt: null,
          },
          data: {
            position: { decrement: 1 },
          },
        }),
      ]);

      this.logger.log(
        `Module ${moduleId} and its chapters deleted successfully`,
      );
    } catch (error) {
      this.logger.error(`Error deleting module ${moduleId}: ${error.message}`);
      throw new BadRequestException("Failed to delete module");
    }
  }
}
