import { BadRequestException, Injectable } from "@nestjs/common";
import { Chapter, Prisma } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { CreateChapterDto } from "../dto/create-chapter.dto";
import { UpdateChapterDto } from "../dto/update-chapter.dto";

@Injectable()
export class ChapterUpdateService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    moduleId: number,
    dto: CreateChapterDto,
    tx: Prisma.TransactionClient = this.prisma,
  ): Promise<Chapter> {
    // Get the highest position in the module
    const highestPosition = await tx.chapter.findFirst({
      where: { moduleId, deletedAt: null },
      orderBy: { position: Prisma.SortOrder.desc },
      select: { position: true },
    });

    const newPosition = (highestPosition?.position || 0) + 1;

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

    return await tx.chapter.create({
      data: chapterData,
    });
  }

  async update(
    chapterId: number,
    dto: UpdateChapterDto,
    tx: Prisma.TransactionClient = this.prisma,
  ): Promise<Chapter> {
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

    return tx.chapter.update({
      where: { id: chapterId },
      data: updateData,
    });
  }

  async delete(
    chapterId: number,
    moduleId: number,
    currentPosition: number,
    tx: Prisma.TransactionClient = this.prisma,
  ) {
    const now = new Date();

    // Soft delete the chapter
    await tx.chapter.update({
      where: { id: chapterId },
      data: { deletedAt: now, position: null },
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
  }
}
