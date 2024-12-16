import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { ModuleValidationService } from "./module-validation.service";
import { ModuleStatus } from "@prisma/client";

@Injectable()
export class ModulePublishService {
  private readonly logger = new Logger(ModulePublishService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly validationService: ModuleValidationService,
  ) {}

  async publish(moduleId: number, courseId: string, userId: string) {
    const module = await this.validationService.validateModuleExists(
      moduleId,
      courseId,
      true,
    );

    this.validationService.validateModulePermission(module, userId);
    this.validationService.validatePublishRequirements(module);

    const publishedModule = await this.prisma.module.update({
      where: { id: moduleId },
      data: { status: ModuleStatus.PUBLISHED },
      include: {
        chapters: {
          where: { deletedAt: null },
          orderBy: { position: "asc" },
        },
      },
    });

    this.logger.log(`Module ${moduleId} published successfully`);
    return publishedModule;
  }

  async unpublish(moduleId: number, courseId: string, userId: string) {
    const module = await this.validationService.validateModuleExists(
      moduleId,
      courseId,
    );

    this.validationService.validateModulePermission(module, userId);

    const unpublishedModule = await this.prisma.module.update({
      where: { id: moduleId },
      data: { status: ModuleStatus.DRAFT },
      include: {
        chapters: {
          where: { deletedAt: null },
          orderBy: { position: "asc" },
        },
      },
    });

    this.logger.log(`Module ${moduleId} unpublished successfully`);
    return unpublishedModule;
  }
}
