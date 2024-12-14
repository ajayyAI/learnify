import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";

@Injectable()
export class ModuleOrderService {
  private readonly logger = new Logger(ModuleOrderService.name);

  constructor(private readonly prisma: PrismaService) {}

  async reorder(moduleIds: number[], courseId: string) {
    try {
      // Single query to get all course modules with their IDs
      const allCourseModules = await this.prisma.module.findMany({
        where: {
          courseId,
          deletedAt: null,
        },
        select: {
          id: true,
        },
        orderBy: {
          position: "asc",
        },
      });

      const courseModuleIds = new Set(allCourseModules.map((m) => m.id));
      const uniqueModuleIds = new Set(moduleIds);

      // Validate module counts and ownership in a single pass
      if (
        allCourseModules.length !== moduleIds.length ||
        moduleIds.length !== uniqueModuleIds.size
      ) {
        throw new BadRequestException(
          "All modules must be included exactly once in the reorder operation",
        );
      }

      // Validate all modules belong to the course
      if (!moduleIds.every((id) => courseModuleIds.has(id))) {
        throw new BadRequestException(
          "Some modules do not belong to this course",
        );
      }

      // Create position updates
      const updates = moduleIds.map((id, index) => ({
        id,
        position: index + 1,
      }));

      // Update positions in transaction
      await this.prisma.$transaction([
        // First set all positions to null
        this.prisma.module.updateMany({
          where: { courseId, deletedAt: null },
          data: { position: null },
        }),
        // Then update with new positions
        ...updates.map((update) =>
          this.prisma.module.update({
            where: { id: update.id },
            data: { position: update.position },
          }),
        ),
      ]);

      this.logger.log(`Successfully reordered modules for course ${courseId}`);

      return await this.prisma.module.findMany({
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
    } catch (error) {
      this.logger.error(
        `Error reordering modules for course ${courseId}: ${error.message}`,
      );
      throw new BadRequestException("Failed to reorder modules");
    }
  }
}
