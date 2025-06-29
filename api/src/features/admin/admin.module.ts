import { Module } from '@nestjs/common';
import { AssetCleanupModule } from './cleanup/cleanup.module';
import { CoursesModule } from './courses/courses-admin.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { InstructorsModule } from './instructors/instructors.module';
import { SupportAdminModule } from './support/support.admin.module';
import { UserAdminModule } from './user/user.admin.module';

@Module({
  imports: [
    CoursesModule,
    InstructorsModule,
    DashboardModule,
    SupportAdminModule,
    UserAdminModule,
    AssetCleanupModule,
  ],
  exports: [CoursesModule],
})
export class AdminModule {}
