import { CertificateModule } from '@/features/certificate/certificate.module';
import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { CourseController } from './course.controller';
import { CourseService } from './course.service';
import { CourseOwnerGuard } from './guards/course-owner.guard';
import { CourseMutationService } from './services/course-mutation.service';
import { CourseQueryService } from './services/course-query.service';
import { CourseStatusService } from './services/course-status.service';
import { CourseValidationService } from './services/course-validation.service';

@Module({
  imports: [PrismaModule, CertificateModule],
  controllers: [CourseController],
  providers: [
    CourseService,
    CourseValidationService,
    CourseQueryService,
    CourseMutationService,
    CourseStatusService,
    CourseOwnerGuard,
  ],
  exports: [CourseService],
})
export class CourseModule {}
