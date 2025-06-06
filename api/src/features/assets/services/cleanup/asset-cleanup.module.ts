import { S3Module } from '@/features/s3/s3.module';
import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { AssetCleanupBaseService } from './asset-cleanup-base.service';
import { AssetCleanupDeletedService } from './asset-cleanup-deleted.service';
import { AssetCleanupFailedService } from './asset-cleanup-failed.service';
import { AssetCleanupOrphanedService } from './asset-cleanup-orphaned.service';
import { AssetCleanupPendingService } from './asset-cleanup-pending.service';
import { AssetCleanupService } from './asset-cleanup.service';

/**
 * Module for asset cleanup services
 * Provides a comprehensive set of services for managing the asset lifecycle
 */
@Module({
  imports: [PrismaModule, S3Module],
  providers: [
    AssetCleanupBaseService,
    AssetCleanupPendingService,
    AssetCleanupFailedService,
    AssetCleanupDeletedService,
    AssetCleanupOrphanedService,
    AssetCleanupService,
  ],
  exports: [AssetCleanupService],
})
export class AssetCleanupModule {}
