import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { SectionValidationService } from "./section-validation.service";
import { SectionWithContents } from "./section-validation.service";

@Injectable()
export class SectionPublishService {
  private readonly logger = new Logger(SectionPublishService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly validationService: SectionValidationService,
  ) {}

  /**
   * Publish a section and all its contents
   * Ensures atomicity using transactions
   */
  async publish(
    sectionId: string,
    courseId: string,
  ): Promise<SectionWithContents> {
    try {
      const validationResult = await this.validationService.validateForPublish(
        sectionId,
        courseId,
      );

      if (!validationResult.isValid) {
        throw new BadRequestException({
          message: "Section cannot be published",
          errors: validationResult.errors,
        });
      }

      return await this.executePublishTransaction(
        sectionId,
        courseId,
        validationResult.metadata,
      );
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof ConflictException
      ) {
        throw error;
      }

      this.logger.error(
        `Failed to publish section ${sectionId}: ${error.message}`,
        error.stack,
      );
      throw new BadRequestException(
        "Failed to publish section. Please try again later.",
      );
    }
  }

  /**
   * Unpublish a section and all its contents
   * Ensures atomicity using transactions
   */
  async unpublish(
    sectionId: string,
    courseId: string,
  ): Promise<SectionWithContents> {
    try {
      await this.validationService.validateForUnpublish(sectionId, courseId);
      return await this.executeUnpublishTransaction(sectionId, courseId);
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof ConflictException
      ) {
        throw error;
      }

      this.logger.error(
        `Failed to unpublish section ${sectionId}: ${error.message}`,
        error.stack,
      );
      throw new BadRequestException(
        "Failed to unpublish section. Please try again later.",
      );
    }
  }

  private executePublishTransaction(
    sectionId: string,
    courseId: string,
    metadata?: { totalDuration: number; contentCount: number },
  ): Promise<SectionWithContents> {
    return this.prisma.$transaction(
      async (tx) => {
        // Update section and all its contents to published
        const updatedSection = await tx.section.update({
          where: { id: sectionId },
          data: {
            isPublished: true,
            contents: {
              updateMany: {
                where: { sectionId },
                data: { isPublished: true },
              },
            },
          },
          include: {
            contents: true,
          },
        });

        // Update course statistics if metadata is provided
        if (metadata) {
          await tx.course.update({
            where: { id: courseId },
            data: {
              totalDuration: {
                increment: metadata.totalDuration,
              },
              totalLectures: {
                increment: metadata.contentCount,
              },
            },
          });
        }

        return updatedSection;
      },
      {
        timeout: 5000, // 5 second timeout
        isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
      },
    );
  }

  private async executeUnpublishTransaction(
    sectionId: string,
    courseId: string,
  ): Promise<SectionWithContents> {
    return this.prisma.$transaction(
      async (tx) => {
        // Get current section data for statistics update
        const currentSection = await tx.section.findUnique({
          where: { id: sectionId },
          include: {
            contents: {
              select: {
                duration: true,
              },
            },
          },
        });

        // Calculate total duration to decrement
        const totalDuration =
          currentSection?.contents.reduce(
            (sum, content) => sum + (content.duration || 0),
            0,
          ) || 0;

        // Update section and all its contents to unpublished
        const updatedSection = await tx.section.update({
          where: { id: sectionId },
          data: {
            isPublished: false,
            contents: {
              updateMany: {
                where: { sectionId },
                data: { isPublished: false },
              },
            },
          },
          include: {
            contents: true,
          },
        });

        // Update course statistics
        await tx.course.update({
          where: { id: courseId },
          data: {
            totalDuration: {
              decrement: totalDuration,
            },
            totalLectures: {
              decrement: currentSection?.contents.length || 0,
            },
          },
        });

        return updatedSection;
      },
      {
        timeout: 5000,
        isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
      },
    );
  }
}
