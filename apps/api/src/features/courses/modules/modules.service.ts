import { Injectable, Logger } from "@nestjs/common";
import { CourseStatus } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { CreateModuleDto } from "./dto/create-module.dto";
import { UpdateModuleDto } from "./dto/update-module.dto";
import { ModuleOrderService } from "./services/module-order.service";
import { ModulePublishService } from "./services/module-publish.service";
import { ModuleUpdateService } from "./services/module-update.service";
import { ModuleValidationService } from "./services/module-validation.service";
import { ModuleWithChapters } from "./types/module.types";

@Injectable()
export class ModulesService {
  private readonly logger = new Logger(ModulesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly validationService: ModuleValidationService,
    private readonly updateService: ModuleUpdateService,
    private readonly publishService: ModulePublishService,
    private readonly orderService: ModuleOrderService,
  ) {}

  /**
   * Create a new module in a course
   */
  async create(
    courseId: string,
    userId: string,
    dto: CreateModuleDto,
  ): Promise<ModuleWithChapters> {
    this.logger.log(`Creating module in course ${courseId} for user ${userId}`);

    await this.validationService.validateCourseAndPermission(courseId, userId);
    const module = await this.updateService.create(courseId, dto);

    this.logger.log(`Created module ${module.id} successfully`);
    return module;
  }

  /**
   * Find all modules in a course
   */
  async findAll(
    courseId: string,
    options?: { instructorId?: string; publishedOnly?: boolean },
  ): Promise<ModuleWithChapters[]> {
    this.logger.log(`Fetching all modules for course ${courseId}`);

    try {
      // If instructor is specified, validate their permission
      if (options?.instructorId) {
        await this.validationService.validateCourseAndPermission(
          courseId,
          options.instructorId,
        );
      }

      const modules = await this.prisma.module.findMany({
        where: {
          courseId,
          deletedAt: null,
          ...(options?.publishedOnly && { isPublished: true }),
          course: {
            ...(options?.publishedOnly && { status: CourseStatus.PUBLISHED }),
          },
        },
        include: {
          chapters: {
            where: {
              deletedAt: null,
              ...(options?.publishedOnly && { isPublished: true }),
            },
            orderBy: { position: "asc" },
          },
          _count: {
            select: {
              chapters: true,
            },
          },
        },
        orderBy: { position: "asc" },
      });

      this.logger.log(`Found ${modules.length} modules for course ${courseId}`);
      return modules;
    } catch (error) {
      this.logger.error(
        `Error fetching modules for course ${courseId}: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Find a specific module by ID
   */
  async findOne(
    moduleId: number,
    courseId: string,
    options?: { instructorId?: string; publishedOnly?: boolean },
  ): Promise<ModuleWithChapters> {
    this.logger.log(`Fetching module ${moduleId} from course ${courseId}`);

    // If instructor is specified, validate their permission
    if (options?.instructorId) {
      await this.validationService.validateCourseAndPermission(
        courseId,
        options.instructorId,
      );
    }

    const module = await this.validationService.validateModuleExists(
      moduleId,
      courseId,
      true,
      options?.publishedOnly,
    );

    this.logger.log(`Found module ${moduleId} successfully`);
    return module;
  }

  /**
   * Update a module's details
   */
  async update(
    moduleId: number,
    courseId: string,
    userId: string,
    dto: UpdateModuleDto,
  ) {
    this.logger.log(
      `Updating module ${moduleId} in course ${courseId} by user ${userId}`,
    );

    const module = await this.validationService.validateModuleExists(
      moduleId,
      courseId,
    );

    this.validationService.validateModulePermission(module, userId);

    const updatedModule = await this.updateService.update(moduleId, dto);

    this.logger.log(`Updated module ${moduleId} successfully`);
    return updatedModule;
  }

  /**
   * Remove a module and its chapters
   */
  async remove(
    moduleId: number,
    courseId: string,
    userId: string,
  ): Promise<void> {
    this.logger.log(
      `Removing module ${moduleId} from course ${courseId} by user ${userId}`,
    );

    const module = await this.validationService.validateModuleExists(
      moduleId,
      courseId,
    );

    this.validationService.validateModulePermission(module, userId);

    await this.updateService.remove(moduleId, courseId, module.position);

    this.logger.log(`Removed module ${moduleId} successfully`);
  }

  /**
   * Reorder modules in a course
   */
  async reorder(
    moduleIds: number[],
    courseId: string,
    userId: string,
  ): Promise<ModuleWithChapters[]> {
    this.logger.log(
      `Reordering modules in course ${courseId} by user ${userId}`,
    );

    await this.validationService.validateCourseAndPermission(courseId, userId);
    const reorderedModules = await this.orderService.reorder(
      moduleIds,
      courseId,
    );

    this.logger.log(`Reordered modules in course ${courseId} successfully`);
    return reorderedModules;
  }

  /**
   * Publish a module
   */
  async publish(
    moduleId: number,
    courseId: string,
    userId: string,
  ): Promise<ModuleWithChapters> {
    this.logger.log(
      `Publishing module ${moduleId} in course ${courseId} by user ${userId}`,
    );

    const publishedModule = await this.publishService.publish(
      moduleId,
      courseId,
      userId,
    );

    this.logger.log(`Published module ${moduleId} successfully`);
    return publishedModule;
  }

  /**
   * Unpublish a module
   */
  async unpublish(
    moduleId: number,
    courseId: string,
    userId: string,
  ): Promise<ModuleWithChapters> {
    this.logger.log(
      `Unpublishing module ${moduleId} in course ${courseId} by user ${userId}`,
    );

    const unpublishedModule = await this.publishService.unpublish(
      moduleId,
      courseId,
      userId,
    );

    this.logger.log(`Unpublished module ${moduleId} successfully`);
    return unpublishedModule;
  }
}
