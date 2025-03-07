import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module";
import { CourseManagementModule } from "./course-management/course-management.module";
import { HealthModule } from "./health/health.module";

const FEATURE_MODULES = [HealthModule, AuthModule, CourseManagementModule];

@Module({
  imports: [...FEATURE_MODULES],
  exports: [...FEATURE_MODULES],
})
export class FeaturesModule {}
