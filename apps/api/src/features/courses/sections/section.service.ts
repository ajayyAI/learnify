import { Injectable, Logger } from "@nestjs/common";
import { Section, UserRole } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { TUser } from "src/shared/types/user.types";
import { CreateSectionDto, UpdateSectionDto } from "./dto/section.dto";
import { SectionOrderService } from "./services/section-order.service";
import { SectionPublishService } from "./services/section-publish.service";
import { SectionUpdateService } from "./services/section-update.service";
import { SectionValidationService } from "./services/section-validation.service";

@Injectable()
export class SectionService {
  private readonly logger = new Logger(SectionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly validationService: SectionValidationService,
    private readonly updateService: SectionUpdateService,
    private readonly publishService: SectionPublishService,
    private readonly orderService: SectionOrderService,
  ) {}

  /**
   * Create a new section in a course
   */
  async create(courseId: string, dto: CreateSectionDto): Promise<Section> {
    this.logger.log(`Creating section in course ${courseId}`);
    const section = await this.updateService.create(courseId, dto);

    this.logger.log(`Created section ${section.id} successfully`);
    return section;
  }

  /**
   * Find all sections in a course
   */
  async findAll(courseId: string, user: TUser): Promise<Section[]> {
    this.logger.log(`Fetching all sections for course ${courseId}`);

    try {
      await this.validationService.validateCourseExists(courseId);

      const isAdmin = user.role === UserRole.ADMIN;

      const sections = await this.prisma.section.findMany({
        where: {
          courseId,
          isPublished: isAdmin ? undefined : true,
        },
        include: {
          contents: {
            orderBy: {
              position: "asc",
            },
          },
        },
        orderBy: {
          position: "asc",
        },
      });

      this.logger.log(
        `Found ${sections.length} sections for course ${courseId}`,
      );
      return sections;
    } catch (error) {
      this.logger.error(
        `Error fetching sections for course ${courseId}: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Find a specific section by ID
   */
  async findOne(
    sectionId: string,
    courseId: string,
    user: TUser,
  ): Promise<Section> {
    this.logger.log(`Fetching section ${sectionId} from course ${courseId}`);

    await this.validationService.validateCourseExists(courseId);

    const isAdmin = user.role === UserRole.ADMIN;

    const section = await this.validationService.validateSectionExists(
      sectionId,
      courseId,
      isAdmin ? undefined : true,
    );

    this.logger.log(`Found section ${sectionId} successfully`);
    return section;
  }

  /**
   * Update a section's details
   */
  async update(
    sectionId: string,
    courseId: string,
    dto: UpdateSectionDto,
  ): Promise<Section> {
    this.logger.log(`Updating section ${sectionId} in course ${courseId}`);
    const updatedSection = await this.updateService.update(
      sectionId,
      courseId,
      dto,
    );

    this.logger.log(`Updated section ${sectionId} successfully`);
    return updatedSection;
  }

  /**
   * Remove a section and its contents
   * This will also reorder the remaining sections to maintain consistent ordering
   */
  async remove(sectionId: string, courseId: string): Promise<void> {
    try {
      this.logger.log(`Removing section ${sectionId} from course ${courseId}`);
      await this.updateService.remove(sectionId, courseId);
      this.logger.log(`Successfully removed section ${sectionId}`);
    } catch (error) {
      this.logger.error(
        `Failed to remove section ${sectionId} from course ${courseId}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Reorder a section relative to another section
   */
  async reorder(
    sourceSectionId: string,
    targetSectionId: string,
    position: "before" | "after",
    courseId: string,
  ): Promise<void> {
    try {
      this.logger.log(
        `Reordering section ${sourceSectionId} ${position} ${targetSectionId} in course ${courseId}`,
      );

      await this.orderService.reorder(
        courseId,
        sourceSectionId,
        targetSectionId,
        position,
      );

      this.logger.log("Section reordered successfully");
    } catch (error) {
      this.logger.error(
        `Failed to reorder section ${sourceSectionId} ${position} ${targetSectionId}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Publish a section and all its contents
   * Validates section exists and meets publishing requirements
   */
  async publish(sectionId: string, courseId: string): Promise<void> {
    try {
      this.logger.log(`Publishing section ${sectionId} in course ${courseId}`);
      await this.publishService.publish(sectionId, courseId);
      this.logger.log(
        `Published section ${sectionId} and its contents successfully`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to publish section ${sectionId} in course ${courseId}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Unpublish a section and all its contents
   * Validates section exists in the course
   */
  async unpublish(sectionId: string, courseId: string): Promise<void> {
    try {
      this.logger.log(
        `Unpublishing section ${sectionId} in course ${courseId}`,
      );
      await this.publishService.unpublish(sectionId, courseId);
      this.logger.log(
        `Unpublished section ${sectionId} and its contents successfully`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to unpublish section ${sectionId} in course ${courseId}`,
        error.stack,
      );
      throw error;
    }
  }
}
