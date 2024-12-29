import { Injectable, Logger } from "@nestjs/common";
import { ModuleStatus } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { TUser } from "src/shared/types/user.types";
import { ModuleValidationService } from "./module-validation.service";

@Injectable()
export class ModulePublishService {
  private readonly logger = new Logger(ModulePublishService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly validationService: ModuleValidationService,
  ) {}

  async publish(moduleId: number, courseId: string, user: TUser) {
    const module = await this.validationService.validateModuleExists(
      moduleId,
      courseId,
      true,
    );

    this.validationService.validateModulePermission(module, user);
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

  async unpublish(moduleId: number, courseId: string, user: TUser) {
    const module = await this.validationService.validateModuleExists(
      moduleId,
      courseId,
    );

    this.validationService.validateModulePermission(module, user);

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
