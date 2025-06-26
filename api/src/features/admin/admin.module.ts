import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { CoursesModule } from './courses/courses-admin.module';

@Module({
  imports: [PrismaModule, CoursesModule],
  exports: [CoursesModule],
})
export class AdminModule {}
