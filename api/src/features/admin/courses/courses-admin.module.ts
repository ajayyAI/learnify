import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { CoursesController } from './courses-admin.controller';
import { CourseDataService } from './services/course-data.service';
import { CourseTransformationService } from './services/course-transformation.service';

@Module({
  imports: [PrismaModule],
  providers: [
    CourseDataService,
    CourseTransformationService,
  ],
  controllers: [CoursesController],
  exports: [
    CourseDataService,
    CourseTransformationService,
  ],
})
export class CoursesModule {}
