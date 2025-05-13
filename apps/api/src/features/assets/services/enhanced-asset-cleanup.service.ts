import { S3Service } from "@/features/s3/s3.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Cron, CronExpression } from "@nestjs/schedule";
import { AssetStatus, Prisma } from "@prisma/client";

/**
 * Enhanced service for comprehensive asset cleanup
 * Implements industry-standard practices for digital asset management:
 * - Cleanup of stale pending assets
 * - Removal of orphaned assets (not linked to any content)
 * - Soft-deleted asset cleanup
 * - S3 storage cleanup for removed assets
 * - Batch processing to minimize database load
 */
@Injectable()
export class EnhancedAssetCleanupService {
  private readonly logger = new Logger(EnhancedAssetCleanupService.name);

  // Default retention periods in days
  // Configuration properties with default values
  // These can be modified temporarily during manual cleanup
  protected pendingAssetRetentionHours = 24;
  protected failedAssetRetentionDays = 7;
  protected deletedAssetRetentionDays = 30;
  protected orphanedAssetRetentionDays = 14;

  // Batch size for processing to avoid long-running transactions
  private readonly batchSize: number = 100;

  // Flag to enable/disable S3 deletion
  protected enableS3Deletion = true;

  constructor(
    private readonly prisma: PrismaService,
    private readonly s3Service: S3Service,
    private readonly configService: ConfigService,
  ) {
    // Override defaults with environment variables if provided
    this.pendingAssetRetentionHours = this.configService.get<number>(
      "ASSET_PENDING_RETENTION_HOURS",
      this.pendingAssetRetentionHours,
    );

    this.failedAssetRetentionDays = this.configService.get<number>(
      "ASSET_FAILED_RETENTION_DAYS",
      this.failedAssetRetentionDays,
    );

    this.deletedAssetRetentionDays = this.configService.get<number>(
      "ASSET_DELETED_RETENTION_DAYS",
      this.deletedAssetRetentionDays,
    );

    this.orphanedAssetRetentionDays = this.configService.get<number>(
      "ASSET_ORPHANED_RETENTION_DAYS",
      this.orphanedAssetRetentionDays,
    );

    this.enableS3Deletion = this.configService.get<boolean>(
      "ENABLE_S3_DELETION",
      this.enableS3Deletion,
    );
  }

  /**
   * Main cleanup job that runs weekly to perform comprehensive asset cleanup
   * Runs on Sunday at 2 AM to minimize impact on system performance
   */
  @Cron(CronExpression.EVERY_WEEK)
  public async weeklyComprehensiveCleanup(): Promise<void> {
    this.logger.log("Starting weekly comprehensive asset cleanup");

    try {
      // Process each cleanup task sequentially to manage system load
      const stalePendingCount = await this.cleanupStalePendingAssets();
      const failedCount = await this.cleanupOldFailedAssets();
      const deletedCount = await this.purgeDeletedAssets();
      const orphanedCount = await this.cleanupOrphanedAssets();

      this.logger.log(
        `Weekly asset cleanup completed: ${stalePendingCount} stale pending, ` +
          `${failedCount} failed, ${deletedCount} deleted, ${orphanedCount} orphaned assets processed`,
      );
    } catch (error) {
      this.logger.error(
        `Error during weekly asset cleanup: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Daily job to clean up stale pending assets
   * This runs more frequently than the weekly job to quickly identify and mark failed uploads
   */
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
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

        // Delete from S3 if enabled
        if (this.enableS3Deletion) {
          await this.deleteAssetsFromS3(failedAssets);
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
        this.logger.debug("No old failed assets found");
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
        this.logger.debug("No old soft-deleted assets found");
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

  /**
   * Identify and clean up orphaned assets that are not linked to any content
   * This prevents storage bloat from unused assets
   */
  public async cleanupOrphanedAssets(): Promise<number> {
    const threshold = new Date(
      Date.now() - this.orphanedAssetRetentionDays * 24 * 60 * 60 * 1000,
    );

    this.logger.log(
      `Cleaning up orphaned assets older than ${this.orphanedAssetRetentionDays} days`,
    );

    let processedCount = 0;
    let batchCount = 0;

    try {
      do {
        // Find orphaned assets (not linked to any content)
        // This complex query identifies assets that have no relations to other entities
        const orphanedAssets = await this.prisma.$queryRaw<
          Array<{ id: string; bucketName: string; objectKey: string }>
        >`
          SELECT a.id, a.bucket_name as "bucketName", a.object_key as "objectKey" 
          FROM asset a
          WHERE a.created_at < ${threshold}
          AND a.status = ${AssetStatus.READY}::text
          AND a.deleted_at IS NULL
          AND NOT EXISTS (SELECT 1 FROM course WHERE thumbnail_id = a.id)
          AND NOT EXISTS (SELECT 1 FROM course WHERE promo_video_id = a.id)
          AND NOT EXISTS (SELECT 1 FROM lesson WHERE media_asset_id = a.id)
          AND NOT EXISTS (SELECT 1 FROM lesson_resource WHERE asset_id = a.id)
          LIMIT ${this.batchSize}
        `;

        if (orphanedAssets.length === 0) {
          break;
        }

        const assetIds = orphanedAssets.map((asset) => asset.id);

        // Soft delete orphaned assets
        await this.prisma.asset.updateMany({
          where: { id: { in: assetIds } },
          data: {
            deletedAt: new Date(),
            metadata: {
              ...Prisma.JsonNull,
              deletionReason: "Orphaned asset cleanup",
              orphanedCleanupAt: new Date().toISOString(),
            },
          },
        });

        batchCount = orphanedAssets.length;
        processedCount += batchCount;

        this.logger.debug(`Soft-deleted ${batchCount} orphaned assets`);
      } while (batchCount === this.batchSize);

      if (processedCount > 0) {
        this.logger.log(`Soft-deleted ${processedCount} orphaned assets`);
      } else {
        this.logger.debug("No orphaned assets found");
      }

      return processedCount;
    } catch (error) {
      this.logger.error(
        `Error cleaning up orphaned assets: ${error.message}`,
        error.stack,
      );
      return 0;
    }
  }

  /**
   * Delete assets from S3 storage
   * This is a helper method used by the cleanup processes
   *
   * @param assets Array of assets with bucketName and objectKey
   */
  private async deleteAssetsFromS3(
    assets: Array<{ bucketName: string; objectKey: string }>,
  ): Promise<void> {
    if (!this.enableS3Deletion) {
      return;
    }

    for (const asset of assets) {
      try {
        const { bucketName, objectKey } = asset;

        if (!(bucketName && objectKey)) {
          continue;
        }

        const success = await this.s3Service.deleteObject(
          bucketName,
          objectKey,
        );

        if (success) {
          this.logger.debug(
            `Deleted object ${objectKey} from bucket ${bucketName}`,
          );
        } else {
          this.logger.warn(
            `Failed to delete object ${objectKey} from bucket ${bucketName}`,
          );
        }
      } catch (error) {
        this.logger.error(
          `Error deleting asset from S3: ${error.message}`,
          error.stack,
        );
        // Continue with next asset even if one fails
      }
    }
  }

  /**
   * Manually trigger asset cleanup with custom retention periods
   * Useful for administrative operations or testing
   */
  public async manualCleanup(
    pendingAssetRetentionHours?: number,
    failedAssetRetentionDays?: number,
    deletedAssetRetentionDays?: number,
    orphanedAssetRetentionDays?: number,
    enableS3Deletion?: boolean,
  ): Promise<{
    stalePendingCount: number;
    failedCount: number;
    deletedCount: number;
    orphanedCount: number;
  }> {
    // Store original values
    const originalPendingHours = this.pendingAssetRetentionHours;
    const originalFailedDays = this.failedAssetRetentionDays;
    const originalDeletedDays = this.deletedAssetRetentionDays;
    const originalOrphanedDays = this.orphanedAssetRetentionDays;
    const originalEnableS3Deletion = this.enableS3Deletion;

    try {
      // Set temporary values for this run if provided
      if (pendingAssetRetentionHours !== undefined) {
        this.pendingAssetRetentionHours = pendingAssetRetentionHours;
      }

      if (failedAssetRetentionDays !== undefined) {
        this.failedAssetRetentionDays = failedAssetRetentionDays;
      }

      if (deletedAssetRetentionDays !== undefined) {
        this.deletedAssetRetentionDays = deletedAssetRetentionDays;
      }

      if (orphanedAssetRetentionDays !== undefined) {
        this.orphanedAssetRetentionDays = orphanedAssetRetentionDays;
      }

      if (enableS3Deletion !== undefined) {
        this.enableS3Deletion = enableS3Deletion;
      }

      // Run cleanup processes
      const stalePendingCount = await this.cleanupStalePendingAssets();
      const failedCount = await this.cleanupOldFailedAssets();
      const deletedCount = await this.purgeDeletedAssets();
      const orphanedCount = await this.cleanupOrphanedAssets();

      return {
        stalePendingCount,
        failedCount,
        deletedCount,
        orphanedCount,
      };
    } finally {
      // Restore original values
      this.pendingAssetRetentionHours = originalPendingHours;
      this.failedAssetRetentionDays = originalFailedDays;
      this.deletedAssetRetentionDays = originalDeletedDays;
      this.orphanedAssetRetentionDays = originalOrphanedDays;
      this.enableS3Deletion = originalEnableS3Deletion;
    }
  }
}
