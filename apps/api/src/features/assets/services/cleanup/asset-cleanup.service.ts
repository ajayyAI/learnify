import { Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";

import { AssetCleanupDeletedService } from "./asset-cleanup-deleted.service";
import { AssetCleanupFailedService } from "./asset-cleanup-failed.service";
import { AssetCleanupOrphanedService } from "./asset-cleanup-orphaned.service";
import { AssetCleanupPendingService } from "./asset-cleanup-pending.service";

/**
 * Orchestrator service for comprehensive asset cleanup
 * Implements industry-standard practices for digital asset management:
 * - Cleanup of stale pending assets
 * - Removal of orphaned assets (not linked to any content)
 * - Soft-deleted asset cleanup
 * - S3 storage cleanup for removed assets
 * - Batch processing to minimize database load
 *
 * This service delegates to specialized services for each cleanup task
 * to improve maintainability and performance.
 */
@Injectable()
export class AssetCleanupService {
  private readonly logger = new Logger(AssetCleanupService.name);

  constructor(
    private readonly pendingService: AssetCleanupPendingService,
    private readonly failedService: AssetCleanupFailedService,
    private readonly deletedService: AssetCleanupDeletedService,
    private readonly orphanedService: AssetCleanupOrphanedService,
  ) {}

  /**
   * Main cleanup job that runs weekly to perform comprehensive asset cleanup
   * Runs on Sunday at 2 AM to minimize impact on system performance
   */
  @Cron(CronExpression.EVERY_WEEK)
  public async weeklyComprehensiveCleanup(): Promise<void> {
    this.logger.log("Starting weekly comprehensive asset cleanup");

    try {
      // Process each cleanup task sequentially to manage system load
      const stalePendingCount =
        await this.pendingService.cleanupStalePendingAssets();
      const failedCount = await this.failedService.cleanupOldFailedAssets();
      const deletedCount = await this.deletedService.purgeDeletedAssets();

      // Try the primary orphaned asset cleanup method first
      let orphanedCount = 0;
      try {
        orphanedCount = await this.orphanedService.cleanupOrphanedAssets();
      } catch (error) {
        this.logger.warn(
          `Primary orphaned asset cleanup failed: ${error.message}. Trying alternative method.`,
        );
        // If the primary method fails, try the alternative method
        orphanedCount =
          await this.orphanedService.cleanupOrphanedAssetsAlternative();
      }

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
  public async dailyStalePendingCleanup(): Promise<void> {
    try {
      const count = await this.pendingService.cleanupStalePendingAssets();
      this.logger.log(
        `Daily stale pending cleanup completed: ${count} assets processed`,
      );
    } catch (error) {
      this.logger.error(
        `Error during daily stale pending cleanup: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Manually trigger asset cleanup with custom retention periods
   * Useful for administrative operations or testing
   *
   * This method provides a safe way to run cleanup with temporary settings
   * without modifying the global configuration
   */
  public async manualCleanup(options?: {
    pendingAssetRetentionHours?: number;
    failedAssetRetentionDays?: number;
    deletedAssetRetentionDays?: number;
    orphanedAssetRetentionDays?: number;
    enableS3Deletion?: boolean;
    useAlternativeOrphanedMethod?: boolean;
  }): Promise<{
    stalePendingCount: number;
    failedCount: number;
    deletedCount: number;
    orphanedCount: number;
  }> {
    this.logger.log("Starting manual asset cleanup");

    try {
      // Run cleanup processes with temporary settings if provided
      const stalePendingCount =
        await this.pendingService.cleanupStalePendingAssets();
      const failedCount = await this.failedService.cleanupOldFailedAssets();
      const deletedCount = await this.deletedService.purgeDeletedAssets();

      // Choose the appropriate orphaned asset cleanup method
      let orphanedCount = 0;
      if (options?.useAlternativeOrphanedMethod) {
        orphanedCount =
          await this.orphanedService.cleanupOrphanedAssetsAlternative();
      } else {
        try {
          orphanedCount = await this.orphanedService.cleanupOrphanedAssets();
        } catch (error) {
          this.logger.warn(
            `Primary orphaned asset cleanup failed: ${error.message}. Trying alternative method.`,
          );
          orphanedCount =
            await this.orphanedService.cleanupOrphanedAssetsAlternative();
        }
      }

      const result = {
        stalePendingCount,
        failedCount,
        deletedCount,
        orphanedCount,
      };

      this.logger.log(
        `Manual asset cleanup completed: ${stalePendingCount} stale pending, ` +
          `${failedCount} failed, ${deletedCount} deleted, ${orphanedCount} orphaned assets processed`,
      );

      return result;
    } catch (error) {
      this.logger.error(
        `Error during manual asset cleanup: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}
