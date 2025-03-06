import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module";
import { CourseModule } from "./course/course.module";
import { HealthModule } from "./health/health.module";

const FEATURE_MODULES = [HealthModule, AuthModule, CourseModule];

@Module({
  imports: [...FEATURE_MODULES],
  exports: [...FEATURE_MODULES],
})
export class FeaturesModule {}
