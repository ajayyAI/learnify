import { R2Module } from '@/features/r2/r2.module';
import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { AssetCleanupController } from './cleanup.controller';
import { AssetCleanupService } from './cleanup.service';
import { AssetCleanupBaseService } from './services/asset/asset-cleanup-base.service';
import { AssetCleanupDeletedService } from './services/asset/asset-cleanup-deleted.service';
import { AssetCleanupFailedService } from './services/asset/asset-cleanup-failed.service';
import { AssetCleanupOrphanedService } from './services/asset/asset-cleanup-orphaned.service';
import { AssetCleanupPendingService } from './services/asset/asset-cleanup-pending.service';
import { WebhookCleanupService } from './services/webhook/webhook-cleanup.service';

/**
 * Module for asset cleanup services
 * Provides a comprehensive set of services for managing the asset lifecycle
 */
@Module({
  imports: [PrismaModule, R2Module],
  controllers: [AssetCleanupController],
  providers: [
    AssetCleanupBaseService,
    AssetCleanupPendingService,
    AssetCleanupFailedService,
    AssetCleanupDeletedService,
    AssetCleanupOrphanedService,
    WebhookCleanupService,
    AssetCleanupService,
  ],
  exports: [AssetCleanupService],
})
export class AssetCleanupModule {}
