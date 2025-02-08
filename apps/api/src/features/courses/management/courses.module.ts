import { Module } from "@nestjs/common";
import { MediaModule } from "src/features/media/media.module";
import { PrismaModule } from "src/infrastructure/prisma/prisma.module";
import { CoursesController } from "./courses.controller";
import { CoursesService } from "./courses.service";
import { CourseInstructorService } from "./services/course-instructors.service";
import { CoursePublishService } from "./services/course-publish.service";
import { CourseUpdateService } from "./services/course-update.service";
import { CourseValidationService } from "./services/course-validation.service";
import { SlugService } from "./services/slug.service";

@Module({
  imports: [PrismaModule, MediaModule],
  controllers: [CoursesController],
  providers: [
    CoursesService,
    CourseValidationService,
    CourseUpdateService,
    CoursePublishService,
    SlugService,
    CourseInstructorService,
  ],
  exports: [CoursesService],
})
export class CoursesModule {}
