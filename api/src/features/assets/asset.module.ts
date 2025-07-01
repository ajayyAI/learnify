import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module, forwardRef } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MuxModule } from '../mux/mux.module';
import { R2Module } from '../r2/r2.module';
import { AssetController } from './asset.controller';
import { AssetConfirmationService } from './services/asset-confirm.service';
import { AssetStatusService } from './services/asset-status.service';
import { AssetValidationService } from './services/asset-validation.service';
import { AssetService } from './services/asset.service';

@Module({
  imports: [PrismaModule, ConfigModule, forwardRef(() => MuxModule), R2Module],
  controllers: [AssetController],
  providers: [
    AssetService,
    AssetStatusService,
    AssetValidationService,
    AssetConfirmationService,
  ],
  exports: [AssetService, AssetStatusService, AssetValidationService],
})
export class AssetModule {}
