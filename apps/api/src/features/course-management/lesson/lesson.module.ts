import { PrismaModule } from "@/infrastructure/prisma/prisma.module";
import { Module } from "@nestjs/common";
import { LessonController } from "./lesson.controller";
import { LessonService } from "./lesson.service";
import { LessonStatusRepository } from "./repository/lesson-status.repository";
import { LessonRepository } from "./repository/lesson.repository";

/**
 * Module for managing course lessons
 */
@Module({
  imports: [PrismaModule],
  controllers: [LessonController],
  providers: [LessonService, LessonRepository, LessonStatusRepository],
  exports: [LessonService, LessonRepository, LessonStatusRepository],
})
export class LessonModule {}
