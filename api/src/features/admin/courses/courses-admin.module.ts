import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { CoursesController } from './courses-admin.controller';
import { CourseDataService } from './services/course-data.service';
import { CourseTransformationService } from './services/course-transformation.service';
import { CourseUpdateService } from './services/course-update.service';
import { CurriculumUpdateService } from './services/curriculum-update.service';
import { LessonPublishingService } from './services/lesson-publishing.service';

@Module({
  imports: [PrismaModule],
  providers: [
    CourseDataService,
    CourseTransformationService,
    CourseUpdateService,
    CurriculumUpdateService,
    LessonPublishingService,
  ],
  controllers: [CoursesController],
  exports: [
    CourseDataService,
    CourseTransformationService,
    CourseUpdateService,
    CurriculumUpdateService,
    LessonPublishingService,
  ],
})
export class CoursesModule {}
