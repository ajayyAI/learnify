import { Injectable } from '@nestjs/common';
import { AssetCleanupBaseService } from './asset-cleanup-base.service';

/**
 * Service responsible for permanently removing soft-deleted assets
 * Handles the final stage of asset lifecycle management
 */
@Injectable()
export class AssetCleanupDeletedService extends AssetCleanupBaseService {
  /**
   * Permanently remove assets that have been soft-deleted for the retention period
   * This frees up database space and ensures proper data lifecycle management
   */
  public async purgeDeletedAssets(): Promise<number> {
    const threshold = new Date(
      Date.now() - this.deletedAssetRetentionDays * 24 * 60 * 60 * 1000,
    );

    this.logger.log(
      `Purging soft-deleted assets older than ${this.deletedAssetRetentionDays} days`,
    );

    let processedCount = 0;
    let batchCount = 0;

    try {
      do {
        // Find assets in batches
        const deletedAssets = await this.prisma.asset.findMany({
          where: {
            deletedAt: {
              not: null,
              lt: threshold,
            },
          },
          take: this.batchSize,
          select: {
            id: true,
            bucketName: true,
            objectKey: true,
          },
        });

        if (deletedAssets.length === 0) {
          break;
        }

        const assetIds = deletedAssets.map((asset) => asset.id);

        // Delete from S3 if enabled and not already done
        if (this.enableS3Deletion) {
          await this.deleteAssetsFromS3(deletedAssets);
        }

        // Hard delete from database
        await this.prisma.asset.deleteMany({
          where: { id: { in: assetIds } },
        });

        batchCount = deletedAssets.length;
        processedCount += batchCount;

        this.logger.debug(
          `Permanently deleted ${batchCount} soft-deleted assets`,
        );
      } while (batchCount === this.batchSize);

      if (processedCount > 0) {
        this.logger.log(
          `Permanently deleted ${processedCount} soft-deleted assets`,
        );
      } else {
        this.logger.debug('No old soft-deleted assets found');
      }

      return processedCount;
    } catch (error) {
      this.logger.error(
        `Error purging deleted assets: ${error.message}`,
        error.stack,
      );
      return 0;
    }
  }
}
