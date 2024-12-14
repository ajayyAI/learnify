import { Module } from "@nestjs/common";
import { PrismaModule } from "src/infrastructure/prisma/prisma.module";
import { ModulesController } from "./modules.controller";
import { ModulesService } from "./modules.service";
import { ModuleOrderService } from "./services/module-order.service";
import { ModulePublishService } from "./services/module-publish.service";
import { ModuleUpdateService } from "./services/module-update.service";
import { ModuleValidationService } from "./services/module-validation.service";

@Module({
  imports: [PrismaModule],
  controllers: [ModulesController],
  providers: [
    ModulesService,
    ModuleValidationService,
    ModuleUpdateService,
    ModulePublishService,
    ModuleOrderService,
  ],
  exports: [ModulesService],
})
export class ModulesModule {}
