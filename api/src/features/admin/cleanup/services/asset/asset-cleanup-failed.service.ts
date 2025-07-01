import { Injectable } from '@nestjs/common';
import { AssetStatus } from '@prisma/client';
import { AssetCleanupBaseService } from './asset-cleanup-base.service';

/**
 * Service responsible for cleaning up failed assets
 * Handles assets that have been in FAILED status for too long
 */
@Injectable()
export class AssetCleanupFailedService extends AssetCleanupBaseService {
  /**
   * Cleanup assets that have been in FAILED status for too long
   * These assets are no longer needed and can be safely removed
   */
  public async cleanupOldFailedAssets(): Promise<number> {
    const threshold = new Date(
      Date.now() - this.failedAssetRetentionDays * 24 * 60 * 60 * 1000,
    );

    this.logger.log(
      `Cleaning up failed assets older than ${this.failedAssetRetentionDays} days`,
    );

    let processedCount = 0;
    let batchCount = 0;

    try {
      do {
        // Find assets in batches
        const failedAssets = await this.prisma.asset.findMany({
          where: {
            status: AssetStatus.FAILED,
            updatedAt: { lt: threshold },
          },
          take: this.batchSize,
          select: {
            id: true,
            bucketName: true,
            objectKey: true,
          },
        });

        if (failedAssets.length === 0) {
          break;
        }

        const assetIds = failedAssets.map((asset) => asset.id);

        // Delete from R2 if enabled
        if (this.enableR2Deletion) {
          await this.deleteAssetsFromR2(failedAssets);
        }

        // Soft delete in database
        await this.prisma.asset.updateMany({
          where: { id: { in: assetIds } },
          data: {
            deletedAt: new Date(),
          },
        });

        batchCount = failedAssets.length;
        processedCount += batchCount;

        this.logger.debug(`Soft-deleted ${batchCount} failed assets`);
      } while (batchCount === this.batchSize);

      if (processedCount > 0) {
        this.logger.log(`Soft-deleted ${processedCount} failed assets`);
      } else {
        this.logger.debug('No old failed assets found');
      }

      return processedCount;
    } catch (error) {
      this.logger.error(
        `Error cleaning up failed assets: ${error.message}`,
        error.stack,
      );
      return 0;
    }
  }
}
