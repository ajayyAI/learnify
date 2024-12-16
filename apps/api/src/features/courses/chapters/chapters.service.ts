import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { CreateChapterDto } from "./dto/create-chapter.dto";
import { UpdateChapterDto } from "./dto/update-chapter.dto";
import { ChapterOrderService } from "./services/chapter-order.service";
import { ChapterPublishService } from "./services/chapter-publish.service";
import { ChapterUpdateService } from "./services/chapter-update.service";
import { ChapterValidationService } from "./services/chapter-validation.service";
import { ChapterWithProgress } from "./types/chapter.types";

@Injectable()
export class ChaptersService {
  private readonly logger = new Logger(ChaptersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly validationService: ChapterValidationService,
    private readonly updateService: ChapterUpdateService,
    private readonly publishService: ChapterPublishService,
    private readonly orderService: ChapterOrderService,
  ) {}

  /**
   * Create a new chapter in a module
   */
  async create(
    moduleId: number,
    courseId: string,
    userId: string,
    dto: CreateChapterDto,
  ): Promise<ChapterWithProgress> {
    this.logger.log(
      `Creating chapter in module ${moduleId} for user ${userId}`,
    );

    try {
      return await this.prisma.$transaction(async (tx) => {
        await this.validationService.validateModuleOwnership(
          moduleId,
          userId,
          courseId,
          tx,
        );
        return this.updateService.create(moduleId, dto, tx);
      });
    } catch (error) {
      this.logger.error(
        `Error creating chapter in module ${moduleId}: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Find all chapters in a module
   */
  async findAll(
    moduleId: number,
    courseId: string,
    instructorId: string,
  ): Promise<ChapterWithProgress[]> {
    this.logger.log(`Fetching all chapters for module ${moduleId}`);

    try {
      // validate their permission
      await this.validationService.validateModuleOwnership(
        moduleId,
        instructorId,
        courseId,
      );

      const chapters = await this.prisma.chapter.findMany({
        where: {
          moduleId,
          deletedAt: null,
        },
        include: {
          video: {
            select: {
              id: true,
              filename: true,
              mimeType: true,
              bucket: true,
              key: true,
            },
          },
          UserProgress: {
            where: {
              enrollment: {
                userId: instructorId,
                status: "ACTIVE",
              },
            },
            select: {
              isCompleted: true,
              watchTimeSeconds: true,
              lastAccessedAt: true,
            },
            take: 1,
          },
        },
        orderBy: { position: "asc" },
      });

      return chapters.map((chapter) => ({
        ...chapter,
        userProgress: chapter.UserProgress?.[0]
          ? {
              isCompleted: chapter.UserProgress[0].isCompleted,
              watchTimeSeconds: chapter.UserProgress[0].watchTimeSeconds,
              lastAccessedAt: chapter.UserProgress[0].lastAccessedAt,
            }
          : undefined,
      }));
    } catch (error) {
      this.logger.error(
        `Error fetching chapters for module ${moduleId}: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Find a specific chapter by ID
   */
  async findOne(
    chapterId: number,
    moduleId: number,
    courseId: string,
    instructorId?: string,
  ): Promise<ChapterWithProgress> {
    this.logger.log(`Fetching chapter ${chapterId}`);

    try {
      await this.validationService.validateModuleOwnership(
        moduleId,
        instructorId,
        courseId,
      );

      const chapter = await this.prisma.chapter.findFirst({
        where: {
          id: chapterId,
          moduleId,
          deletedAt: null,
        },
        include: {
          video: {
            select: {
              id: true,
              filename: true,
              mimeType: true,
              bucket: true,
              key: true,
            },
          },
          UserProgress: {
            where: {
              enrollment: {
                userId: instructorId,
                status: "ACTIVE",
              },
            },
            select: {
              isCompleted: true,
              watchTimeSeconds: true,
              lastAccessedAt: true,
            },
            take: 1,
          },
        },
      });

      if (!chapter) {
        throw new NotFoundException(`Chapter ${chapterId} not found`);
      }

      return {
        ...chapter,
        userProgress: chapter.UserProgress?.[0]
          ? {
              isCompleted: chapter.UserProgress[0].isCompleted,
              watchTimeSeconds: chapter.UserProgress[0].watchTimeSeconds,
              lastAccessedAt: chapter.UserProgress[0].lastAccessedAt,
            }
          : undefined,
      };
    } catch (error) {
      this.logger.error(
        `Error fetching chapter ${chapterId}: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Update a chapter
   */
  async update(
    chapterId: number,
    moduleId: number,
    userId: string,
    dto: UpdateChapterDto,
  ): Promise<ChapterWithProgress> {
    this.logger.log(`Updating chapter ${chapterId}`);

    try {
      return await this.prisma.$transaction(async (tx) => {
        await this.validationService.validateChapterAccess(
          chapterId,
          moduleId,
          userId,
          tx,
        );
        return this.updateService.update(chapterId, dto, tx);
      });
    } catch (error) {
      this.logger.error(
        `Error updating chapter ${chapterId}: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Delete a chapter
   */
  async delete(
    chapterId: number,
    moduleId: number,
    userId: string,
  ): Promise<ChapterWithProgress> {
    this.logger.log(`Deleting chapter ${chapterId}`);

    try {
      return await this.prisma.$transaction(async (tx) => {
        const chapter = await this.validationService.validateChapterAccess(
          chapterId,
          moduleId,
          userId,
          tx,
        );

        await this.updateService.delete(
          chapterId,
          moduleId,
          chapter.position,
          tx,
        );
        return chapter;
      });
    } catch (error) {
      this.logger.error(
        `Error deleting chapter ${chapterId}: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Reorder chapters in a module
   */
  async reorder(
    moduleId: number,
    courseId: string,
    userId: string,
    chapterIds: number[],
  ): Promise<ChapterWithProgress[]> {
    this.logger.log(`Reordering chapters in module ${moduleId}`);

    try {
      return await this.prisma.$transaction(async (tx) => {
        await this.validationService.validateModuleOwnership(
          moduleId,
          userId,
          courseId,
          tx,
        );
        return this.orderService.reorder(moduleId, chapterIds, tx);
      });
    } catch (error) {
      this.logger.error(
        `Error reordering chapters in module ${moduleId}: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Publish a chapter
   */
  async publish(
    chapterId: number,
    moduleId: number,
    userId: string,
  ): Promise<ChapterWithProgress> {
    this.logger.log(`Publishing chapter ${chapterId}`);

    try {
      return await this.prisma.$transaction(async (tx) => {
        const chapter = await this.validationService.validateChapterAccess(
          chapterId,
          moduleId,
          userId,
          tx,
        );

        if (!chapter.title?.trim()) {
          throw new BadRequestException(
            "Chapter title is required for publishing",
          );
        }

        if (!chapter.content?.trim()) {
          throw new BadRequestException(
            "Chapter content is required for publishing",
          );
        }

        if (!chapter.videoAssetId) {
          throw new BadRequestException(
            "Video asset is required for publishing",
          );
        }

        if (!chapter.durationSeconds || chapter.durationSeconds <= 0) {
          throw new BadRequestException(
            "Valid video duration is required for publishing",
          );
        }

        const videoAsset = await tx.asset.findUnique({
          where: {
            id: chapter.videoAssetId,
            deletedAt: null,
          },
        });

        if (!videoAsset) {
          throw new BadRequestException("Video asset not found or deleted");
        }

        return this.publishService.publish(chapterId, tx);
      });
    } catch (error) {
      this.logger.error(
        `Error publishing chapter ${chapterId}: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Unpublish a chapter
   */
  async unpublish(
    chapterId: number,
    moduleId: number,
    userId: string,
  ): Promise<ChapterWithProgress> {
    this.logger.log(`Unpublishing chapter ${chapterId}`);

    try {
      return await this.prisma.$transaction(async (tx) => {
        await this.validationService.validateChapterAccess(
          chapterId,
          moduleId,
          userId,
          tx,
        );
        return this.publishService.unpublish(chapterId, tx);
      });
    } catch (error) {
      this.logger.error(
        `Error unpublishing chapter ${chapterId}: ${error.message}`,
      );
      throw error;
    }
  }
}
