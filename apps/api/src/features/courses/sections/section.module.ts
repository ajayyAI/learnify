import { Module } from "@nestjs/common";
import { PrismaModule } from "src/infrastructure/prisma/prisma.module";
import { SectionController } from "./section.controller";
import { SectionService } from "./section.service";
import { SectionOrderService } from "./services/section-order.service";
import { SectionPublishService } from "./services/section-publish.service";
import { SectionUpdateService } from "./services/section-update.service";
import { SectionValidationService } from "./services/section-validation.service";

@Module({
  imports: [PrismaModule],
  controllers: [SectionController],
  providers: [
    SectionService,
    SectionValidationService,
    SectionUpdateService,
    SectionPublishService,
    SectionOrderService,
  ],
  exports: [SectionService],
})
export class SectionModule {}
