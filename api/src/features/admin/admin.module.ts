import { Module } from '@nestjs/common';
import { CoursesModule } from './courses/courses-admin.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { InstructorsModule } from './instructors/instructors.module';
import { SupportAdminModule } from './support/support.admin.module';

@Module({
  imports: [
    CoursesModule,
    InstructorsModule,
    DashboardModule,
    SupportAdminModule,
  ],
  exports: [CoursesModule],
})
export class AdminModule {}
