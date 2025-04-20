import { MuxModule } from "@/features/mux/mux.module";
import { PrismaModule } from "@/infrastructure/prisma/prisma.module";
import { Module } from "@nestjs/common";
import { LessonController } from "./lesson.controller";
import { LessonService } from "./lesson.service";
import {
  LessonProgressRepository,
  LessonRepository,
  LessonStatusRepository,
} from "./repository";

/**
 * Module for managing course lessons
 */
@Module({
  imports: [PrismaModule, MuxModule],
  controllers: [LessonController],
  providers: [
    LessonService,
    LessonRepository,
    LessonProgressRepository,
    LessonStatusRepository,
  ],
  exports: [LessonService],
})
export class LessonModule {}
