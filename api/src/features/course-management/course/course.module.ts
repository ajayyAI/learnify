import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { CourseController } from './course.controller';
import { CourseService } from './course.service';

import { CourseQueryService } from './services/course-query.service';
import { CourseStatusService } from './services/course-status.service';

@Module({
  imports: [PrismaModule],
  controllers: [CourseController],
  providers: [CourseService, CourseQueryService, CourseStatusService],
  exports: [CourseService],
})
export class CourseModule {}
