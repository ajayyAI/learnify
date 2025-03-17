import { PrismaModule } from "@/infrastructure/prisma/prisma.module";
import { Module, forwardRef } from "@nestjs/common";
import { MuxModule } from "../mux/mux.module";
import { S3Module } from "../s3/s3.module";
import { AssetController } from "./asset.controller";
import { AssetCleanupService } from "./services/asset-cleanup.service";
import { AssetLessonService } from "./services/asset-lesson.service";
import { AssetPublicService } from "./services/asset-public.service";
import { AssetStatusService } from "./services/asset-status.service";
import { AssetValidationService } from "./services/asset-validation.service";

@Module({
  imports: [PrismaModule, S3Module, forwardRef(() => MuxModule)],
  controllers: [AssetController],
  providers: [
    AssetStatusService,
    AssetValidationService,
    AssetPublicService,
    AssetLessonService,
    AssetCleanupService,
  ],
  exports: [AssetStatusService],
})
export class AssetModule {}
