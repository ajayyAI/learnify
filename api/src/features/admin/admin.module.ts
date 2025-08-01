import { Module } from '@nestjs/common';
import { AssetAdminModule } from './asset/asset.admin.module';
import { CategoryAdminModule } from './category/category.admin.module';
import { CertificateAdminModule } from './certificate/certificate.admin.module';
import { AssetCleanupModule } from './cleanup/cleanup.module';
import { CoursesModule } from './courses/courses-admin.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { EnrollmentAdminModule } from './enrollment/enrollment.admin.module';
import { InstructorsModule } from './instructors/instructors.module';
import { ReviewAdminModule } from './review/review.admin.module';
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
    AssetAdminModule,
    CategoryAdminModule,
    CertificateAdminModule,
    EnrollmentAdminModule,
    ReviewAdminModule,
  ],
  exports: [CoursesModule],
})
export class AdminModule {}
