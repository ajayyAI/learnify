import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { Chapter, Prisma } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { CreateChapterDto } from "./dto/create-chapter.dto";
import { UpdateChapterDto } from "./dto/update-chapter.dto";

type ChapterWithProgress = Chapter & {
  userProgress?: {
    isCompleted: boolean;
    watchTimeSeconds: number;
    lastAccessedAt: Date;
  };
};

@Injectable()
export class ChaptersService {
  private readonly logger = new Logger(ChaptersService.name);

  constructor(private readonly prisma: PrismaService) {}

  private async validateModuleOwnership(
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

  private async validateChapterAccess(
    chapterId: number,
    moduleId: number,
    courseId: string,
    userId: string,
    requireInstructor = true,
    tx: Prisma.TransactionClient = this.prisma,
  ) {
    // First validate module ownership
    await this.validateModuleOwnership(moduleId, userId, courseId, tx);

    const chapter = await tx.chapter.findFirst({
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

    if (requireInstructor && chapter.module.course.instructorId !== userId) {
      throw new ForbiddenException(
        "You do not have permission to modify this chapter",
      );
    }

    return chapter;
  }

  async create(
    moduleId: number,
    courseId: string,
    userId: string,
    dto: CreateChapterDto,
  ) {
    this.logger.log(`Creating chapter in module ${moduleId} by user ${userId}`);

    try {
      return await this.prisma.$transaction(async (tx) => {
        // Validate module ownership
        await this.validateModuleOwnership(moduleId, userId, courseId, tx);

        // Get the current highest position for the module
        const highestPosition = await tx.chapter.findFirst({
          where: {
            moduleId,
            deletedAt: null,
          },
          orderBy: { position: "desc" },
          select: { position: true },
        });

        const newPosition = (highestPosition?.position || 0) + 1;

        // Validate video asset if provided
        if (dto.videoAssetId) {
          const videoAsset = await tx.asset.findUnique({
            where: {
              id: dto.videoAssetId,
              deletedAt: null,
            },
          });

          if (!videoAsset) {
            throw new BadRequestException(
              `Video asset with ID ${dto.videoAssetId} not found`,
            );
          }
        }

        const chapterData: Prisma.ChapterUncheckedCreateInput = {
          moduleId,
          title: dto.title.trim(),
          description: dto.description?.trim(),
          content: dto.content?.trim(),
          position: newPosition,
          videoAssetId: dto.videoAssetId,
          durationSeconds: dto.durationSeconds,
          isPreview: dto.isPreview,
          isPublished: false,
        };

        const chapter = await tx.chapter.create({
          data: chapterData,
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
          },
        });

        // Update module's total duration if chapter has duration
        if (dto.durationSeconds) {
          await tx.module.update({
            where: { id: moduleId },
            data: {
              estimatedTimeMinutes: {
                increment: Math.ceil(dto.durationSeconds / 60),
              },
            },
          });
        }

        this.logger.log(
          `Successfully created chapter ${chapter.id} in module ${moduleId}`,
        );
        return chapter;
      });
    } catch (error) {
      this.logger.error(
        `Failed to create chapter in module ${moduleId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async findAll(
    moduleId: number,
    courseId: string,
    userId?: string,
  ): Promise<ChapterWithProgress[]> {
    this.logger.log(
      `Fetching all chapters for module ${moduleId} in course ${courseId}`,
    );

    // Validate module exists and belongs to course
    await this.validateModuleOwnership(moduleId, userId, courseId);

    const chapters = await this.prisma.chapter.findMany({
      where: {
        moduleId: moduleId,
        deletedAt: null,
      },
      orderBy: { position: "asc" },
    });

    if (!userId) {
      return chapters;
    }

    // If user is logged in, fetch progress
    const chapterIds = chapters.map((chapter) => chapter.id);
    const progress = await this.prisma.userProgress.findMany({
      where: {
        chapterId: { in: chapterIds },
        enrollment: {
          userId: userId,
          status: "ACTIVE",
        },
      },
    });

    const progressMap = new Map(progress.map((p) => [p.chapterId, p]));

    return chapters.map(
      (chapter): ChapterWithProgress => ({
        ...chapter,
        userProgress: progressMap.get(chapter.id)
          ? {
              isCompleted: progressMap.get(chapter.id)?.isCompleted,
              watchTimeSeconds: progressMap.get(chapter.id)?.watchTimeSeconds,
              lastAccessedAt: progressMap.get(chapter.id)?.lastAccessedAt,
            }
          : undefined,
      }),
    );
  }

  async findOne(
    chapterId: number,
    moduleId: number,
    courseId: string,
    userId?: string,
  ): Promise<ChapterWithProgress> {
    try {
      // Validate module exists and belongs to course
      await this.validateModuleOwnership(moduleId, userId, courseId);

      const chapter = await this.prisma.chapter.findFirst({
        where: {
          id: chapterId,
          moduleId,
          module: {
            courseId: courseId,
          },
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
          ...(userId && {
            UserProgress: {
              where: {
                enrollment: {
                  userId,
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
          }),
        },
      });

      if (!chapter) {
        throw new NotFoundException(
          `Chapter with ID ${chapterId} not found in module ${moduleId}`,
        );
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
        `Failed to find chapter ${chapterId} in module ${moduleId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async update(
    chapterId: number,
    moduleId: number,
    courseId: string,
    userId: string,
    dto: UpdateChapterDto,
  ) {
    this.logger.log(
      `Updating chapter ${chapterId} in module ${moduleId} by user ${userId}`,
    );

    try {
      return await this.prisma.$transaction(async (tx) => {
        // Validate chapter access and ownership
        const currentChapter = await this.validateChapterAccess(
          chapterId,
          moduleId,
          courseId,
          userId,
          true,
          tx,
        );

        // Validate video asset if provided
        if (dto.videoAssetId) {
          const videoAsset = await tx.asset.findUnique({
            where: {
              id: dto.videoAssetId,
              deletedAt: null,
            },
          });

          if (!videoAsset) {
            throw new BadRequestException(
              `Video asset with ID ${dto.videoAssetId} not found`,
            );
          }
        }

        const updateData: Prisma.ChapterUncheckedUpdateInput = {
          ...(dto.title && { title: dto.title.trim() }),
          ...(dto.description && { description: dto.description.trim() }),
          ...(dto.content && { content: dto.content.trim() }),
          ...(dto.videoAssetId && { videoAssetId: dto.videoAssetId }),
          ...(dto.durationSeconds && { durationSeconds: dto.durationSeconds }),
          ...(typeof dto.isPreview === "boolean" && {
            isPreview: dto.isPreview,
          }),
        };

        const chapter = await tx.chapter.update({
          where: { id: chapterId },
          data: updateData,
          include: {
            video: {
              select: {
                id: true,
                bucket: true,
                key: true,
                filename: true,
                mimeType: true,
              },
            },
          },
        });

        // Update module's estimated time if duration changed
        if (
          dto.durationSeconds &&
          dto.durationSeconds !== currentChapter.durationSeconds
        ) {
          const durationDiffMinutes = Math.ceil(
            (dto.durationSeconds - currentChapter.durationSeconds) / 60,
          );
          await tx.module.update({
            where: { id: moduleId },
            data: {
              estimatedTimeMinutes: {
                increment: durationDiffMinutes,
              },
            },
          });
        }

        this.logger.log(`Successfully updated chapter ${chapterId}`);
        return chapter;
      });
    } catch (error) {
      this.logger.error(
        `Failed to update chapter ${chapterId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async remove(
    chapterId: number,
    moduleId: number,
    courseId: string,
    userId: string,
  ) {
    this.logger.log(
      `Removing chapter ${chapterId} from module ${moduleId} by user ${userId}`,
    );

    try {
      // Validate module ownership and get chapter in a single transaction
      return await this.prisma.$transaction(async (tx) => {
        // Validate module ownership
        await this.validateModuleOwnership(moduleId, userId, courseId, tx);

        // Get chapter with its current position
        const chapter = await tx.chapter.findFirst({
          where: {
            id: chapterId,
            moduleId,
            deletedAt: null,
          },
          select: {
            id: true,
            position: true,
            durationSeconds: true,
          },
        });

        if (!chapter) {
          throw new NotFoundException(
            `Chapter with ID ${chapterId} not found in module ${moduleId}`,
          );
        }

        const now = new Date();
        const currentPosition = chapter.position;

        // Soft delete the chapter and set position to null
        const deletedChapter = await tx.chapter.update({
          where: { id: chapterId },
          data: {
            deletedAt: now,
            position: null, // Explicitly set position to null
          },
        });

        // After deletion, shift down positions of subsequent chapters
        await tx.chapter.updateMany({
          where: {
            moduleId,
            position: { gt: currentPosition },
            deletedAt: null,
          },
          data: {
            position: { decrement: 1 },
          },
        });

        // Update module's estimated time if chapter had duration
        if (chapter.durationSeconds) {
          await tx.module.update({
            where: { id: moduleId },
            data: {
              estimatedTimeMinutes: {
                decrement: Math.ceil(chapter.durationSeconds / 60),
              },
            },
          });
        }

        this.logger.log(
          `Successfully removed chapter ${chapterId} and reordered remaining chapters`,
        );
        return deletedChapter;
      });
    } catch (error) {
      this.logger.error(
        `Failed to remove chapter ${chapterId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async reorder(
    moduleId: number,
    courseId: string,
    userId: string,
    chapterIds: number[],
  ) {
    this.logger.log(
      `Reordering chapters in module ${moduleId} by user ${userId}`,
    );

    try {
      return await this.prisma.$transaction(async (tx) => {
        // Validate module ownership
        await this.validateModuleOwnership(moduleId, userId, courseId, tx);

        // Get all chapters for the module to ensure proper positioning
        const allChapters = await tx.chapter.findMany({
          where: {
            moduleId,
            deletedAt: null,
          },
          orderBy: { position: "asc" },
          select: { id: true, position: true },
        });

        // Verify all provided chapterIds exist in the module
        const chapterSet = new Set(chapterIds);
        const existingIds = new Set(allChapters.map((c) => c.id));
        const invalidIds = [...chapterSet].filter((id) => !existingIds.has(id));

        if (invalidIds.length > 0) {
          this.logger.warn(
            `Invalid chapter IDs provided for module ${moduleId}: ${invalidIds.join(", ")}`,
          );
          throw new BadRequestException("Invalid chapter IDs provided");
        }

        // Step 1: Temporarily set positions to null to avoid unique constraint conflicts
        await tx.chapter.updateMany({
          where: {
            moduleId,
            deletedAt: null,
          },
          data: { position: null },
        });

        // Step 2: Calculate new positions for all chapters
        const chapterPositions = new Map<number, number>();
        let position = 1;

        // First, assign positions to the chapters being reordered
        for (const chapterId of chapterIds) {
          chapterPositions.set(chapterId, position++);
        }

        // Then, assign positions to remaining chapters that weren't in the reorder list
        for (const chapter of allChapters) {
          if (!chapterPositions.has(chapter.id)) {
            chapterPositions.set(chapter.id, position++);
          }
        }

        // Step 3: Update all chapters with their new positions
        const updates = Array.from(chapterPositions.entries()).map(
          ([id, position]) =>
            tx.chapter.update({
              where: { id },
              data: {
                position,
                updatedAt: new Date(),
              },
            }),
        );

        await Promise.all(updates);

        // Return the updated chapters in their new order
        const updatedChapters = await tx.chapter.findMany({
          where: {
            moduleId,
            deletedAt: null,
          },
          orderBy: { position: "asc" },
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
          },
        });

        this.logger.log(
          `Successfully reordered chapters in module ${moduleId}`,
        );
        return updatedChapters;
      });
    } catch (error) {
      this.logger.error(
        `Failed to reorder chapters in module ${moduleId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async publish(
    chapterId: number,
    moduleId: number,
    courseId: string,
    userId: string,
  ) {
    this.logger.log(
      `Publishing chapter ${chapterId} in module ${moduleId} by user ${userId}`,
    );

    try {
      return await this.prisma.$transaction(async (tx) => {
        // Validate chapter access and ownership with course validation
        const chapter = await this.validateChapterAccess(
          chapterId,
          moduleId,
          courseId,
          userId,
          true,
          tx,
        );

        if (!chapter.videoAssetId) {
          throw new BadRequestException(
            "Cannot publish chapter without a video asset",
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

        const updatedChapter = await tx.chapter.update({
          where: { id: chapterId },
          data: {
            isPublished: true,
          },
          include: {
            video: {
              select: {
                id: true,
                bucket: true,
                key: true,
                filename: true,
                mimeType: true,
              },
            },
          },
        });

        this.logger.log(`Successfully published chapter ${chapterId}`);
        return updatedChapter;
      });
    } catch (error) {
      this.logger.error(
        `Failed to publish chapter ${chapterId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async unpublish(
    chapterId: number,
    moduleId: number,
    courseId: string,
    userId: string,
  ) {
    this.logger.log(
      `Unpublishing chapter ${chapterId} in module ${moduleId} by user ${userId}`,
    );

    try {
      return await this.prisma.$transaction(async (tx) => {
        // Validate chapter access and ownership with course validation
        await this.validateChapterAccess(
          chapterId,
          moduleId,
          courseId,
          userId,
          true,
          tx,
        );

        const updatedChapter = await tx.chapter.update({
          where: { id: chapterId },
          data: { isPublished: false },
        });

        this.logger.log(`Successfully unpublished chapter ${chapterId}`);
        return updatedChapter;
      });
    } catch (error) {
      this.logger.error(
        `Failed to unpublish chapter ${chapterId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async updateProgress(
    chapterId: number,
    moduleId: number,
    courseId: string,
    enrollmentId: number,
    watchTimeSeconds: number,
  ) {
    this.logger.log(
      `Updating progress for chapter ${chapterId}, enrollment ${enrollmentId}, watchTime: ${watchTimeSeconds}s`,
    );

    try {
      return await this.prisma.$transaction(async (tx) => {
        // Validate module exists and belongs to course
        await this.validateModuleOwnership(moduleId, null, courseId, tx);

        // Validate chapter exists and is published
        const chapter = await tx.chapter.findFirst({
          where: {
            id: chapterId,
            moduleId,
            isPublished: true,
            deletedAt: null,
          },
        });

        if (!chapter) {
          throw new NotFoundException(
            "Chapter not found, not published, or deleted",
          );
        }

        // Validate enrollment exists and is active
        const enrollment = await tx.enrollment.findFirst({
          where: {
            id: enrollmentId,
            status: "ACTIVE",
            courseId: courseId,
          },
        });

        if (!enrollment) {
          throw new NotFoundException("Enrollment not found or not active");
        }

        // Calculate completion status (90% watched)
        const isCompleted = watchTimeSeconds >= chapter.durationSeconds * 0.9;

        // Update or create progress
        const progress = await tx.userProgress.upsert({
          where: {
            enrollmentId_chapterId: {
              enrollmentId,
              chapterId,
            },
          },
          create: {
            enrollmentId,
            chapterId,
            watchTimeSeconds,
            isCompleted,
            lastAccessedAt: new Date(),
            ...(isCompleted && { completedAt: new Date() }),
          },
          update: {
            watchTimeSeconds: {
              set: Math.max(watchTimeSeconds, chapter.durationSeconds),
            },
            isCompleted,
            lastAccessedAt: new Date(),
            ...(isCompleted && { completedAt: new Date() }),
          },
        });

        this.logger.log(
          `Successfully updated progress for chapter ${chapterId}, enrollment ${enrollmentId}`,
        );
        return progress;
      });
    } catch (error) {
      this.logger.error(
        `Failed to update progress for chapter ${chapterId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}
