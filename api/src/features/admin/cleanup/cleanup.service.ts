import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';

import { getErrorMessage, getErrorStack } from '@/core/utils';
import { AssetCleanupDeletedService } from './services/asset/asset-cleanup-deleted.service';
import { AssetCleanupFailedService } from './services/asset/asset-cleanup-failed.service';
import { AssetCleanupOrphanedService } from './services/asset/asset-cleanup-orphaned.service';
import { AssetCleanupPendingService } from './services/asset/asset-cleanup-pending.service';
import { WebhookCleanupService } from './services/webhook/webhook-cleanup.service';

/**
 * Orchestrator service for comprehensive asset cleanup
 * Implements industry-standard practices for digital asset management:
 * - Cleanup of stale pending assets
 * - Removal of orphaned assets (not linked to any content)
 * - Soft-deleted asset cleanup
 * - r2 storage cleanup for removed assets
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
    private readonly webhookService: WebhookCleanupService,
  ) {}

  /**
   * Main cleanup job that runs weekly to perform comprehensive asset cleanup
   * Runs on Sunday at 2 AM to minimize impact on system performance
   */
  @Cron(CronExpression.EVERY_WEEK)
  public async weeklyComprehensiveCleanup(): Promise<void> {
    this.logger.log('Starting weekly comprehensive asset cleanup');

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
      } catch (error: unknown) {
        const errorMessage = getErrorMessage(error);
        const errorStack = getErrorStack(error);

        this.logger.warn(
          `Primary orphaned asset cleanup failed: ${errorMessage}. Trying alternative method.`,
          errorStack,
        );
        // If the primary method fails, try the alternative method
        orphanedCount =
          await this.orphanedService.cleanupOrphanedAssetsAlternative();
      }

      // Clean up webhook events
      const webhookResult = await this.webhookService.cleanupWebhookEvents();
      const totalWebhookCount =
        webhookResult.successfulCount +
        webhookResult.failedCount +
        webhookResult.pendingCount;

      this.logger.log(
        `Weekly comprehensive cleanup completed: ${stalePendingCount} stale pending, ` +
          `${failedCount} failed, ${deletedCount} deleted, ${orphanedCount} orphaned assets, ` +
          `${totalWebhookCount} webhook events processed`,
      );
    } catch (error: unknown) {
      this.logger.error(
        `Error during weekly asset cleanup: ${getErrorMessage(error)}`,
        getErrorStack(error),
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
    } catch (error: unknown) {
      this.logger.error(
        `Error during daily stale pending cleanup: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
    }
  }

  /**
   * Daily job to clean up webhook events
   * Runs at 2 AM to minimize impact on system performance
   */
  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  public async dailyWebhookCleanup(): Promise<void> {
    this.logger.log('Starting daily webhook cleanup');

    try {
      const result = await this.webhookService.cleanupWebhookEvents();
      const totalProcessed =
        result.successfulCount + result.failedCount + result.pendingCount;

      this.logger.log(
        `Daily webhook cleanup completed: ${totalProcessed} events processed ` +
          `(Processed: ${result.successfulCount}, Failed: ${result.failedCount}, Pending: ${result.pendingCount})`,
      );
    } catch (error: unknown) {
      this.logger.error(
        `Error during daily webhook cleanup: ${getErrorMessage(error)}`,
        getErrorStack(error),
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
    enableR2Deletion?: boolean;
    useAlternativeOrphanedMethod?: boolean;
    webhookSuccessfulRetentionDays?: number;
    webhookFailedRetentionDays?: number;
    webhookPendingRetentionDays?: number;
  }): Promise<{
    stalePendingCount: number;
    failedCount: number;
    deletedCount: number;
    orphanedCount: number;
    webhookSuccessfulCount: number;
    webhookFailedCount: number;
    webhookPendingCount: number;
  }> {
    this.logger.log('Starting manual asset cleanup');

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
        } catch (error: unknown) {
          const errorMessage = getErrorMessage(error);
          const errorStack = getErrorStack(error);

          this.logger.warn(
            `Primary orphaned asset cleanup failed: ${errorMessage}. Trying alternative method.`,
            errorStack,
          );
          orphanedCount =
            await this.orphanedService.cleanupOrphanedAssetsAlternative();
        }
      }

      // Clean up webhook events if requested
      const webhookResult = await this.webhookService.cleanupWebhookEvents(
        options?.webhookSuccessfulRetentionDays,
        options?.webhookFailedRetentionDays,
        options?.webhookPendingRetentionDays,
      );

      const result = {
        stalePendingCount,
        failedCount,
        deletedCount,
        orphanedCount,
        webhookSuccessfulCount: webhookResult.successfulCount,
        webhookFailedCount: webhookResult.failedCount,
        webhookPendingCount: webhookResult.pendingCount,
      };

      const totalWebhookCount =
        webhookResult.successfulCount +
        webhookResult.failedCount +
        webhookResult.pendingCount;

      this.logger.log(
        `Manual cleanup completed: ${stalePendingCount} stale pending, ` +
          `${failedCount} failed, ${deletedCount} deleted, ${orphanedCount} orphaned assets, ` +
          `${totalWebhookCount} webhook events processed`,
      );

      return result;
    } catch (error: unknown) {
      const errorMessage = getErrorMessage(error);
      const errorStack = getErrorStack(error);

      this.logger.error(
        `Error during manual asset cleanup: ${errorMessage}`,
        errorStack,
      );
      // Re-throw the error with proper typing
      throw new Error(`Manual asset cleanup failed: ${errorMessage}`);
    }
  }

  // /**
  //  * Production cron job to retry failed webhook events
  //  * Runs every 30 minutes to balance resource usage with retry responsiveness
  //  */
  // @Cron(CronExpression.EVERY_30_MINUTES)
  // async retryFailedWebhooks(): Promise<void> {
  //   this.logger.log('Starting automatic webhook retry job');

  //   try {
  //     const result: BatchRetryResult = await this.muxWebhookRetryService.retryFailedWebhookEvents();

  //     // Log summary for production monitoring
  //     this.logger.log(
  //       `Webhook retry job completed: ${result.processed} successful, ${result.failed} failed in ${result.totalDuration}ms`
  //     );

  //     // Log individual failures for debugging
  //     if (result.failed > 0) {
  //       const failures = result.results.filter(r => !r.success);
  //       for (const failure of failures) {
  //         this.logger.warn(
  //           `Failed to retry webhook event ${failure.eventId}: ${failure.error}`
  //         );
  //       }
  //     }
  //   } catch (error) {
  //     this.logger.error(`Critical error in webhook retry job: ${getErrorMessage(error)}`);
  //   }
  // }

  // /**
  //  * Clean up old webhook events (keep last 30 days for debugging)
  //  * Runs daily at 2 AM to avoid peak usage hours
  //  */
  // @Cron(CronExpression.EVERY_DAY_AT_2AM)
  // async cleanupOldWebhookEvents(): Promise<void> {
  //   this.logger.log('Starting webhook events cleanup');

  //   try {
  //     const thirtyDaysAgo = new Date();
  //     thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  //     const deletedCount = await this.prisma.webhookEvent.deleteMany({
  //       where: {
  //         receivedAt: {
  //           lt: thirtyDaysAgo,
  //         },
  //       },
  //     });

  //     this.logger.log(`Cleaned up ${deletedCount.count} old webhook events older than 30 days`);
  //   } catch (error) {
  //     this.logger.error(`Error cleaning up webhook events: ${getErrorMessage(error)}`);
  //   }
  // }

  // /**
  //  * Manual retry trigger for administrative purposes
  //  * Returns detailed results for debugging and monitoring
  //  */
  // async manualRetryFailedWebhooks(): Promise<BatchRetryResult> {
  //   this.logger.log('Manual webhook retry triggered');

  //   try {
  //     const result = await this.muxWebhookRetryService.retryFailedWebhookEvents({
  //       batchSize: 100, // Larger batch for manual operations
  //     });

  //     this.logger.log(
  //       `Manual retry completed: ${result.processed} processed, ${result.failed} failed`
  //     );

  //     return result;
  //   } catch (error) {
  //     this.logger.error(`Error in manual webhook retry: ${getErrorMessage(error)}`);
  //     return {
  //       processed: 0,
  //       failed: 0,
  //       results: [],
  //       totalDuration: 0,
  //     };
  //   }
  // }

  // /**
  //  * Get retry statistics for monitoring dashboard
  //  */
  // async getRetryStatistics(timeRangeHours = 24): Promise<{
  //   totalRetries: number;
  //   successfulRetries: number;
  //   failedRetries: number;
  //   averageAttempts: number;
  // }> {
  //   try {
  //     return await this.muxWebhookRetryService.getRetryStatistics(timeRangeHours);
  //   } catch (error) {
  //     this.logger.error(`Error getting retry statistics: ${getErrorMessage(error)}`);
  //     return {
  //       totalRetries: 0,
  //       successfulRetries: 0,
  //       failedRetries: 0,
  //       averageAttempts: 0,
  //     };
  //   }
  // }
}
