import { Module } from "@nestjs/common";
import { PrismaModule } from "src/infrastructure/prisma/prisma.module";
import { CoursesController } from "./courses.controller";
import { CoursesService } from "./courses.service";
import { CoursePublishService } from "./services/course-publish.service";
import { CourseUpdateService } from "./services/course-update.service";
import { CourseValidationService } from "./services/course-validation.service";
import { SlugService } from "./services/slug.service";
import { MediaModule } from "src/features/media/media.module";

@Module({
  imports: [PrismaModule, MediaModule],
  controllers: [CoursesController],
  providers: [
    CoursesService,
    CourseValidationService,
    CourseUpdateService,
    CoursePublishService,
    SlugService,
  ],
  exports: [CoursesService],
})
export class CoursesModule {}
