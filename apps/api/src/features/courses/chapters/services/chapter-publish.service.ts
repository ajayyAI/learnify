import { Injectable } from "@nestjs/common";
import { ChapterStatus, Prisma } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { ChapterWithProgress } from "../types/chapter.types";

@Injectable()
export class ChapterPublishService {
  constructor(private readonly prisma: PrismaService) {}

  async publish(
    chapterId: number,
    tx: Prisma.TransactionClient = this.prisma,
  ): Promise<ChapterWithProgress> {
    // Update the chapter
    return await tx.chapter.update({
      where: { id: chapterId },
      data: {
        status: ChapterStatus.PUBLISHED,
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
        module: {
          select: {
            id: true,
            title: true,
            courseId: true,
          },
        },
      },
    });
  }

  async unpublish(
    chapterId: number,
    tx: Prisma.TransactionClient = this.prisma,
  ): Promise<ChapterWithProgress> {
    return await tx.chapter.update({
      where: { id: chapterId },
      data: { status: ChapterStatus.DRAFT },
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
        module: {
          select: {
            id: true,
            title: true,
            courseId: true,
          },
        },
      },
    });
  }
}
