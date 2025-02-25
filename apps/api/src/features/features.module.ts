import { Module } from "@nestjs/common";
import { HealthModule } from "./health/health.module";

const FEATURE_MODULES = [HealthModule];

@Module({
  imports: [...FEATURE_MODULES],
  exports: [...FEATURE_MODULES],
})
export class FeaturesModule {}
