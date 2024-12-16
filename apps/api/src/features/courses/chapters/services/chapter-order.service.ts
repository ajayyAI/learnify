import { Injectable, Logger } from "@nestjs/common";
import { BadRequestException } from "@nestjs/common";
import { Chapter, Prisma } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";

@Injectable()
export class ChapterOrderService {
  private readonly logger = new Logger(ChapterOrderService.name);

  constructor(private readonly prisma: PrismaService) {}

  async reorder(
    moduleId: number,
    chapterIds: number[],
    tx: Prisma.TransactionClient = this.prisma,
  ): Promise<Chapter[]> {
    try {
      // Single query to get all module chapters with their IDs
      const allModuleChapters = await tx.chapter.findMany({
        where: {
          moduleId,
          deletedAt: null,
        },
        select: {
          id: true,
        },
        orderBy: {
          position: Prisma.SortOrder.asc,
        },
      });

      const moduleChapterIds = new Set(allModuleChapters.map((c) => c.id));
      const uniqueChapterIds = new Set(chapterIds);

      // Validate chapter counts
      if (
        allModuleChapters.length !== chapterIds.length ||
        chapterIds.length !== uniqueChapterIds.size
      ) {
        throw new BadRequestException(
          "All chapters must be included exactly once in the reorder operation",
        );
      }

      // Validate all chapters belong to the module
      if (!chapterIds.every((id) => moduleChapterIds.has(id))) {
        throw new BadRequestException(
          "Some chapters do not belong to this module",
        );
      }

      // Create position updates
      const updates = chapterIds.map((id, index) => ({
        id,
        position: index + 1,
      }));

      // First set all positions to null
      await tx.chapter.updateMany({
        where: { moduleId, deletedAt: null },
        data: { position: null },
      });

      // Then update with new positions in bulk
      await Promise.all(
        updates.map((update) =>
          tx.chapter.update({
            where: { id: update.id },
            data: { position: update.position },
          }),
        ),
      );

      this.logger.log(`Successfully reordered chapters for module ${moduleId}`);

      // Return updated chapters
      return await tx.chapter.findMany({
        where: {
          moduleId,
          deletedAt: null,
        },
        orderBy: { position: Prisma.SortOrder.asc },
      });
    } catch (error) {
      this.logger.error(
        `Error reordering chapters for module ${moduleId}: ${error.message}`,
      );
      throw error;
    }
  }
}
