import { AssetModule } from '@/features/assets/asset.module';
import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { CoursesController } from './courses-admin.controller';
import { CourseDataService } from './services/course-data.service';
import { CourseManagementService } from './services/course-management.service';
import { CourseTransformationService } from './services/course-transformation.service';
import { CourseUpdateService } from './services/course-update.service';
import { CurriculumUpdateService } from './services/curriculum-update.service';
import { LessonContentUpdateService } from './services/lesson-content-update.service';
import { LessonPublishingService } from './services/lesson-publishing.service';

@Module({
  imports: [PrismaModule, AssetModule],
  providers: [
    CourseDataService,
    CourseManagementService,
    CourseTransformationService,
    CourseUpdateService,
    CurriculumUpdateService,
    LessonPublishingService,
    LessonContentUpdateService,
  ],
  controllers: [CoursesController],
  exports: [
    CourseDataService,
    CourseManagementService,
    CourseTransformationService,
    CourseUpdateService,
    CurriculumUpdateService,
    LessonPublishingService,
    LessonContentUpdateService,
  ],
})
export class CoursesModule {}
