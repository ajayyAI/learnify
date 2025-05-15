import { Injectable } from "@nestjs/common";
import { AssetStatus, Prisma } from "@prisma/client";
import { AssetCleanupBaseService } from "./asset-cleanup-base.service";

/**
 * Service responsible for cleaning up stale pending assets
 * Identifies assets that have been in PENDING status for too long and marks them as FAILED
 */
@Injectable()
export class AssetCleanupPendingService extends AssetCleanupBaseService {
  /**
   * Clean up stale pending assets that have been in PENDING status for too long
   * This helps identify failed uploads that were never completed
   */
  public async cleanupStalePendingAssets(): Promise<number> {
    const threshold = new Date(
      Date.now() - this.pendingAssetRetentionHours * 60 * 60 * 1000,
    );

    this.logger.log(
      `Cleaning up stale pending assets older than ${this.pendingAssetRetentionHours} hours`,
    );

    let processedCount = 0;
    let batchCount = 0;

    try {
      do {
        // Find assets in batches to avoid memory issues
        const staleAssets = await this.prisma.asset.findMany({
          where: {
            status: AssetStatus.PENDING,
            createdAt: { lt: threshold },
          },
          take: this.batchSize,
          select: { id: true },
        });

        if (staleAssets.length === 0) {
          break;
        }

        const assetIds = staleAssets.map((asset) => asset.id);

        // Mark assets as FAILED
        await this.prisma.asset.updateMany({
          where: { id: { in: assetIds } },
          data: {
            status: AssetStatus.FAILED,
            metadata: {
              ...Prisma.JsonNull,
              failureReason: "Asset upload timed out",
              failedAt: new Date().toISOString(),
            },
          },
        });

        batchCount = staleAssets.length;
        processedCount += batchCount;

        this.logger.debug(
          `Marked ${batchCount} stale pending assets as FAILED`,
        );
      } while (batchCount === this.batchSize);

      if (processedCount > 0) {
        this.logger.log(
          `Marked ${processedCount} stale pending assets as FAILED`,
        );
      } else {
        this.logger.debug("No stale pending assets found");
      }

      return processedCount;
    } catch (error) {
      this.logger.error(
        `Error cleaning up stale pending assets: ${error.message}`,
        error.stack,
      );
      return 0;
    }
  }
}
