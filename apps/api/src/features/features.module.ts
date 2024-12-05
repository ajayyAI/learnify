import { Module } from "@nestjs/common";
import { AuthModule } from "../modules/auth/auth.module";
import { CourseCategoryModule } from "../modules/course-category/course-category.module";
import { HealthModule } from "../modules/health/health.module";

const FEATURE_MODULES = [
  AuthModule,
  HealthModule,
  CourseCategoryModule,
];

@Module({
  imports: [...FEATURE_MODULES],
  exports: [...FEATURE_MODULES],
})
export class FeaturesModule {}
