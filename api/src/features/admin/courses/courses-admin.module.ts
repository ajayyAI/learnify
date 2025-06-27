import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { CoursesController } from './courses-admin.controller';
import { CourseDataService } from './services/course-data.service';
import { CourseTransformationService } from './services/course-transformation.service';
import { CourseUpdateService } from './services/course-update.service';

@Module({
  imports: [PrismaModule],
  providers: [
    CourseDataService,
    CourseTransformationService,
    CourseUpdateService,
  ],
  controllers: [CoursesController],
  exports: [
    CourseDataService,
    CourseTransformationService,
    CourseUpdateService,
  ],
})
export class CoursesModule {}
