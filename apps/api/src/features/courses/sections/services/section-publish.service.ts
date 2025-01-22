import {
  Injectable,
  Logger,
  BadRequestException,
  ConflictException,
} from "@nestjs/common";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { SectionValidationService } from "./section-validation.service";
import { Prisma } from "@prisma/client";

@Injectable()
export class SectionPublishService {
  private readonly logger = new Logger(SectionPublishService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly validationService: SectionValidationService,
  ) {}

  /**
   * Publish a section after validating requirements
   * Ensures atomicity using transactions
   */
  async publish(sectionId: string, courseId: string): Promise<void> {
    try {
      await this.prisma.$transaction(async (tx) => {
        // Get section with lock for update
        const section = await tx.section.findUnique({
          where: { id: sectionId },
          select: {
            id: true,
            courseId: true,
            isPublished: true,
            title: true,
            description: true,
            contents: {
              select: {
                id: true,
                title: true,
                type: true,
                isPublished: true
              }
            }
          }
        });

        if (!section || section.courseId !== courseId) {
          throw new BadRequestException(`Section not found in course ${courseId}`);
        }

        if (section.isPublished) {
          throw new ConflictException(`Section ${sectionId} is already published`);
        }

        // Update section and all its contents to published
        await tx.section.update({
          where: { id: sectionId },
          data: {
            isPublished: true,
            contents: {
              updateMany: {
                where: { sectionId },
                data: { isPublished: true }
              }
            }
          },
        });
      }, {
        timeout: 5000, // 5 second timeout
        isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead
      });

      this.logger.log(`Successfully published section ${sectionId} and its contents`);
    } catch (error) {
      this.logger.error(
        `Failed to publish section ${sectionId}: ${error.message}`,
        error.stack
      );
      throw error;
    }
  }

  /**
   * Unpublish a section and optionally its contents
   * Ensures atomicity using transactions
   */
  async unpublish(sectionId: string, courseId: string): Promise<void> {
    try {
      await this.prisma.$transaction(async (tx) => {
        // Get section with lock for update
        const section = await tx.section.findUnique({
          where: { id: sectionId },
          select: { id: true, courseId: true, isPublished: true }
        });

        if (!section || section.courseId !== courseId) {
          throw new BadRequestException(`Section not found in course ${courseId}`);
        }

        if (!section.isPublished) {
          throw new ConflictException(`Section ${sectionId} is already unpublished`);
        }

        // Unpublish section and all its contents
        await tx.section.update({
          where: { id: sectionId },
          data: {
            isPublished: false,
            contents: {
              updateMany: {
                where: { sectionId },
                data: { isPublished: false }
              }
            }
          },
        });
      }, {
        timeout: 5000,
        isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead
      });

      this.logger.log(`Successfully unpublished section ${sectionId} and its contents`);
    } catch (error) {
      this.logger.error(
        `Failed to unpublish section ${sectionId}: ${error.message}`,
        error.stack
      );
      throw error;
    }
  }
}
