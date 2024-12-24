import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module";
import { AwsModule } from "./aws/aws.module";
import { CoursesModule } from "./courses/courses.module";
import { HealthModule } from "./health/health.module";
import { MediaModule } from "./media/media.module";

const FEATURE_MODULES = [
  AuthModule,
  HealthModule,
  CoursesModule,
  AwsModule,
  MediaModule,
];

@Module({
  imports: [...FEATURE_MODULES],
  exports: [...FEATURE_MODULES],
})
export class FeaturesModule {}
