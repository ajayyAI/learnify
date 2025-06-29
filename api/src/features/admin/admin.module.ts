import { Module } from '@nestjs/common';
import { CoursesModule } from './courses/courses-admin.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { InstructorsModule } from './instructors/instructors.module';

@Module({
  imports: [CoursesModule, InstructorsModule, DashboardModule],
  exports: [CoursesModule],
})
export class AdminModule {}
