import { Injectable, Logger } from "@nestjs/common";
import { NotFoundException } from "@nestjs/common";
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

  async create(courseId: string, dto: CreateSectionDto): Promise<Section> {
    try {
      await this.validationService.validateCourseExists(courseId);

      const position = await this.orderService.getInitialPosition(courseId);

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

  async remove(sectionId: string, courseId: string): Promise<void> {
    try {
      await this.prisma.$transaction(
        async (tx) => {
          // Get section with lock for update
          const section = await tx.section.findUnique({
            where: { id: sectionId },
            select: {
              id: true,
              courseId: true,
              position: true,
              _count: {
                select: { contents: true },
              },
            },
          });

          if (!section || section.courseId !== courseId) {
            throw new NotFoundException(
              `Section not found in course ${courseId}`,
            );
          }

          if (section._count.contents > 0) {
            // Delete all contents first
            await tx.content.deleteMany({
              where: { sectionId },
            });
            this.logger.log(
              `Deleted ${section._count.contents} contents from section ${sectionId}`,
            );
          }

          // Delete the section
          await tx.section.delete({
            where: {
              id: sectionId,
              courseId,
            },
          });

          // Get and update positions of remaining sections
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

          // Reorder remaining sections if any
          if (remainingSections.length > 0) {
            await Promise.all(
              remainingSections.map((s) =>
                tx.section.update({
                  where: { id: s.id },
                  data: {
                    position: (
                      BigInt(s.position) -
                      BigInt(this.orderService.POSITION_INCREMENT)
                    ).toString(),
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
          timeout: 5000, // 5 second timeout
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
