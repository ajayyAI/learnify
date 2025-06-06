import { CertificateModule } from '@/features/certificate/certificate.module';
import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module } from '@nestjs/common';
import {
  AccessControlService,
  CertificateHandlingService,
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
    CertificateHandlingService,
  ],
  exports: [WatchCourseService],
})
export class WatchCourseModule {}
