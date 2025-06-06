import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module, forwardRef } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MuxModule } from '../mux/mux.module';
import { S3Module } from '../s3/s3.module';
import { AssetController } from './asset.controller';
import { AssetCleanupController } from './controllers/asset-cleanup.controller';
import { AssetLessonService } from './services/asset-lesson.service';
import { AssetPublicService } from './services/asset-public.service';
import { AssetStatusService } from './services/asset-status.service';
import { AssetValidationService } from './services/asset-validation.service';
import { AssetCleanupModule } from './services/cleanup/asset-cleanup.module';

@Module({
  imports: [
    PrismaModule,
    S3Module,
    ConfigModule,
    forwardRef(() => MuxModule),
    AssetCleanupModule,
  ],
  controllers: [AssetController, AssetCleanupController],
  providers: [
    AssetStatusService,
    AssetValidationService,
    AssetPublicService,
    AssetLessonService,
  ],
  exports: [AssetStatusService],
})
export class AssetModule {}
