import { AssetModule } from '@/features/assets/asset.module';
import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { CoursesController } from './courses-admin.controller';
import { CourseDataService } from './services/course-data.service';
import { CourseManagementService } from './services/course-management.service';
import { CoursePublishingService } from './services/course-publishing.service';
import { CourseTransformationService } from './services/course-transformation.service';
import { CourseUpdateService } from './services/course-update.service';
import { CurriculumUpdateService } from './services/curriculum-update.service';
import { LessonContentManagementService } from './services/lesson-content-management.service';
import { LessonContentUpdateService } from './services/lesson-content-update.service';
import { LessonPublishingService } from './services/lesson-publishing.service';

@Module({
  imports: [PrismaModule, AssetModule],
  providers: [
    CourseDataService,
    CourseManagementService,
    CoursePublishingService,
    CourseTransformationService,
    CourseUpdateService,
    CurriculumUpdateService,
    LessonPublishingService,
    LessonContentUpdateService,
    LessonContentManagementService,
  ],
  controllers: [CoursesController],
  exports: [
    CourseDataService,
    CourseManagementService,
    CoursePublishingService,
    CourseTransformationService,
    CourseUpdateService,
    CurriculumUpdateService,
    LessonPublishingService,
    LessonContentUpdateService,
    LessonContentManagementService,
  ],
})
export class CoursesModule {}
