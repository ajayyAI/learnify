import { PrismaModule } from "@/infrastructure/prisma/prisma.module";
import { Module } from "@nestjs/common";
import { ChapterController } from "./chapter.controller";
import { ChapterRepository } from "./chapter.repository";
import { ChapterService } from "./chapter.service";

@Module({
  imports: [PrismaModule],
  controllers: [ChapterController],
  providers: [ChapterService, ChapterRepository],
  exports: [ChapterService],
})
export class ChapterModule {}
