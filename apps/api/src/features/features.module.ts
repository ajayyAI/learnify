import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module";
import { CoursesModule } from "./courses/courses.module";
import { HealthModule } from "./health/health.module";
import { MediaModule } from "./media/media.module";

const FEATURE_MODULES = [
  AuthModule,
  HealthModule,
  CoursesModule,
  MediaModule,
];

@Module({
  imports: [...FEATURE_MODULES],
  exports: [...FEATURE_MODULES],
})
export class FeaturesModule {}
