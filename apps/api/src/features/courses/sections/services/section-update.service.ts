import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { Prisma, Section } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { CreateSectionDto, UpdateSectionDto } from "../dto/section.dto";
import { SectionOrderService } from "./section-order.service";
import { SectionValidationService } from "./section-validation.service";

@Injectable()
export class SectionUpdateService {
  private readonly logger = new Logger(SectionUpdateService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly validationService: SectionValidationService,
    private readonly orderService: SectionOrderService,
  ) {}

  /**
   * Create a new section for the given course.
   * Uses the order service to calculate the initial numeric position.
   */
  async create(courseId: string, dto: CreateSectionDto): Promise<Section> {
    try {
      await this.validationService.validateCourseExists(courseId);

      // Get the initial position (as BigInt) for the new section.
      const position: bigint =
        await this.orderService.getInitialPosition(courseId);

      const section = await this.prisma.section.create({
        data: {
          title: dto.title,
          description: dto.description || null,
          position,
          courseId,
        },
        include: {
          contents: true,
        },
      });

      this.logger.log(
        `Section ${section.id} created successfully for course ${courseId}`,
      );
      return section;
    } catch (error) {
      this.logger.error(
        `Error creating section for course ${courseId}: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Update an existing section.
   */
  async update(
    sectionId: string,
    courseId: string,
    dto: UpdateSectionDto,
  ): Promise<Section> {
    try {
      await this.validationService.validateSectionExists(sectionId, courseId);

      const updatedSection = await this.prisma.section.update({
        where: { id: sectionId },
        data: {
          title: dto.title,
          description: dto.description,
        },
        include: {
          contents: true,
        },
      });

      this.logger.log(`Section ${sectionId} updated successfully`);
      return updatedSection;
    } catch (error) {
      this.logger.error(
        `Error updating section ${sectionId}: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Remove a section and its contents.
   * After deletion, reorders any remaining sections by adjusting their positions.
   */
  async remove(sectionId: string, courseId: string): Promise<void> {
    try {
      await this.prisma.$transaction(
        async (tx) => {
          // Retrieve the section along with its position and count of its contents.
          const section = await tx.section.findUnique({
            where: { id: sectionId },
            select: {
              id: true,
              courseId: true,
              position: true,
              _count: { select: { contents: true } },
            },
          });

          if (!section || section.courseId !== courseId) {
            throw new NotFoundException(
              `Section not found in course ${courseId}`,
            );
          }

          // If the section has contents, delete them first.
          if (section._count.contents > 0) {
            await tx.content.deleteMany({
              where: { sectionId },
            });
            this.logger.log(
              `Deleted ${section._count.contents} contents from section ${sectionId}`,
            );
          }

          // Delete the section.
          await tx.section.delete({
            where: { id: sectionId },
          });

          // Fetch remaining sections with positions greater than the deleted section’s position.
          const remainingSections = await tx.section.findMany({
            where: {
              courseId,
              position: {
                gt: section.position,
              },
            },
            orderBy: { position: "asc" },
            select: { id: true, position: true },
          });

          // Update the positions of the remaining sections.
          if (remainingSections.length > 0) {
            await Promise.all(
              remainingSections.map((s) =>
                tx.section.update({
                  where: { id: s.id },
                  data: {
                    position:
                      BigInt(s.position) - this.orderService.POSITION_INCREMENT,
                  },
                }),
              ),
            );
            this.logger.log(
              `Reordered ${remainingSections.length} remaining sections`,
            );
          }
        },
        {
          timeout: 5000, // 5-second timeout for the transaction.
          isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
        },
      );

      this.logger.log(
        `Successfully removed section ${sectionId} and its contents`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to remove section ${sectionId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}
