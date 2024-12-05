import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module";
import { HealthModule } from "./health/health.module";
import { CoursesModule } from "./courses/courses.module";

const FEATURE_MODULES = [
  AuthModule,
  HealthModule,
  CoursesModule,
];

@Module({
  imports: [...FEATURE_MODULES],
  exports: [...FEATURE_MODULES],
})
export class FeaturesModule {}
