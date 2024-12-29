import { Injectable, Logger } from "@nestjs/common";
import { Prisma, UserRole } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { TUser } from "src/shared/types/user.types";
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
    user: TUser,
    dto: CreateModuleDto,
  ): Promise<ModuleWithChapters> {
    this.logger.log(
      `Creating module in course ${courseId} for ${user.role === UserRole.ADMIN ? "admin" : "instructor"} ${user.id}`,
    );

    await this.validationService.validateCourseAndPermission(courseId, user);
    const module = await this.updateService.create(courseId, dto);

    this.logger.log(`Created module ${module.id} successfully`);
    return module;
  }

  /**
   * Find all modules in a course
   */
  async findAll(courseId: string, user: TUser): Promise<ModuleWithChapters[]> {
    this.logger.log(`Fetching all modules for course ${courseId}`);

    try {
      await this.validationService.validateCourseAndPermission(courseId, user);

      const modules = await this.prisma.module.findMany({
        where: {
          courseId,
          deletedAt: null,
        },
        include: {
          chapters: {
            where: {
              deletedAt: null,
            },
            orderBy: { position: Prisma.SortOrder.asc },
          },
          _count: {
            select: {
              chapters: {
                where: {
                  deletedAt: null,
                },
              },
            },
          },
        },
        orderBy: { position: Prisma.SortOrder.asc },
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
    user: TUser,
  ): Promise<ModuleWithChapters> {
    this.logger.log(`Fetching module ${moduleId} from course ${courseId}`);

    await this.validationService.validateCourseAndPermission(courseId, user);

    const module = await this.validationService.validateModuleExists(
      moduleId,
      courseId,
      true,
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
    user: TUser,
    dto: UpdateModuleDto,
  ) {
    this.logger.log(
      `Updating module ${moduleId} in course ${courseId} by ${user.role === UserRole.ADMIN ? "admin" : "instructor"} ${user.id}`,
    );

    const module = await this.validationService.validateModuleExists(
      moduleId,
      courseId,
    );

    this.validationService.validateModulePermission(module, user);

    const updatedModule = await this.updateService.update(moduleId, dto);

    this.logger.log(`Updated module ${moduleId} successfully`);
    return updatedModule;
  }

  /**
   * Remove a module and its chapters
   */
  async remove(moduleId: number, courseId: string, user: TUser): Promise<void> {
    this.logger.log(
      `Removing module ${moduleId} from course ${courseId} by ${user.role === UserRole.ADMIN ? "admin" : "instructor"} ${user.id}`,
    );

    const module = await this.validationService.validateModuleExists(
      moduleId,
      courseId,
    );

    this.validationService.validateModulePermission(module, user);

    await this.updateService.remove(moduleId, courseId, module.position);

    this.logger.log(`Removed module ${moduleId} successfully`);
  }

  /**
   * Reorder modules in a course
   */
  async reorder(
    moduleIds: number[],
    courseId: string,
    user: TUser,
  ): Promise<ModuleWithChapters[]> {
    this.logger.log(
      `Reordering modules in course ${courseId} by ${user.role === UserRole.ADMIN ? "admin" : "instructor"} ${user.id}`,
    );

    await this.validationService.validateCourseAndPermission(courseId, user);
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
    user: TUser,
  ): Promise<ModuleWithChapters> {
    this.logger.log(
      `Publishing module ${moduleId} in course ${courseId} by ${user.role === UserRole.ADMIN ? "admin" : "instructor"} ${user.id}`,
    );

    const publishedModule = await this.publishService.publish(
      moduleId,
      courseId,
      user,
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
    user: TUser,
  ): Promise<ModuleWithChapters> {
    this.logger.log(
      `Unpublishing module ${moduleId} in course ${courseId} by ${user.role === UserRole.ADMIN ? "admin" : "instructor"} ${user.id}`,
    );

    const unpublishedModule = await this.publishService.unpublish(
      moduleId,
      courseId,
      user,
    );

    this.logger.log(`Unpublished module ${moduleId} successfully`);
    return unpublishedModule;
  }
}
