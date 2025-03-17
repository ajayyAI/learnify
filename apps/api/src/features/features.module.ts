import { Module } from "@nestjs/common";
import { AssetModule } from "./assets/asset.module";
import { AuthModule } from "./auth/auth.module";
import { CourseManagementModule } from "./course-management/course-management.module";
import { HealthModule } from "./health/health.module";
import { MuxModule } from "./mux/mux.module";
import { PaymentModule } from "./payment/payment.module";
import { S3Module } from "./s3/s3.module";

const FEATURE_MODULES = [
  HealthModule,
  AuthModule,
  CourseManagementModule,
  AssetModule,
  S3Module,
  MuxModule,
  PaymentModule,
];

@Module({
  imports: [...FEATURE_MODULES],
  exports: [...FEATURE_MODULES],
})
export class FeaturesModule {}
