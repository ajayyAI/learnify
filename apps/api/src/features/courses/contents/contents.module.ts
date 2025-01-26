import { Module } from "@nestjs/common";
import { MediaModule } from "src/features/media/media.module";
import { PrismaModule } from "src/infrastructure/prisma/prisma.module";
import { ContentsController } from "./contents.controller";
import { ContentsService } from "./contents.service";
import { ContentOrderService } from "./services/content-order.service";
import { ContentValidationService } from "./services/content-validation.service";

@Module({
  imports: [PrismaModule, MediaModule],
  controllers: [ContentsController],
  providers: [ContentsService, ContentOrderService, ContentValidationService],
  exports: [ContentsService],
})
export class ContentsModule {}
