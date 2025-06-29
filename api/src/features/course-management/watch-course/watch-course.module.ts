import { CertificateModule } from '@/features/course-management/certificate/certificate.module';
import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module } from '@nestjs/common';
import {
  AccessControlService,
  CourseMetadataService,
  CourseStructureService,
  LessonDetailsService,
  ProgressTrackingService,
} from './services';
import { WatchCourseController } from './watch-course.controller';
import { WatchCourseService } from './watch-course.service';

/**
 * Module for managing course lessons
 */
@Module({
  imports: [PrismaModule, CertificateModule],
  controllers: [WatchCourseController],
  providers: [
    WatchCourseService,
    AccessControlService,
    CourseStructureService,
    LessonDetailsService,
    ProgressTrackingService,
    CourseMetadataService,
  ],
  exports: [WatchCourseService],
})
export class WatchCourseModule {}
