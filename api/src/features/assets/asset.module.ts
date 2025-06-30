import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module, forwardRef } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MuxModule } from '../mux/mux.module';
import { S3Module } from '../s3/s3.module';
import { AssetController } from './asset.controller';
import { AssetStatusService } from './services/asset-status.service';
import { AssetValidationService } from './services/asset-validation.service';
import { AssetService } from './services/asset.service';

@Module({
  imports: [PrismaModule, S3Module, ConfigModule, forwardRef(() => MuxModule)],
  controllers: [AssetController],
  providers: [AssetService, AssetStatusService, AssetValidationService],
  exports: [AssetService, AssetStatusService, AssetValidationService],
})
export class AssetModule {}
