import { Module } from "@nestjs/common";
import { ChaptersController } from "./chapters.controller";
import { ChaptersService } from "./chapters.service";
import { ChapterOrderService } from "./services/chapter-order.service";
import { ChapterPublishService } from "./services/chapter-publish.service";
import { ChapterUpdateService } from "./services/chapter-update.service";
import { ChapterValidationService } from "./services/chapter-validation.service";

@Module({
  imports: [],
  controllers: [ChaptersController],
  providers: [
    ChaptersService,
    ChapterValidationService,
    ChapterUpdateService,
    ChapterPublishService,
    ChapterOrderService,
  ],
  exports: [ChaptersService],
})
export class ChaptersModule {}
