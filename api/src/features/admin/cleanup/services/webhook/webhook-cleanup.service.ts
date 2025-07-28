import { Injectable } from '@nestjs/common';
import { WebhookProcessingStatus } from '@prisma/client';
import { AssetCleanupBaseService } from '../asset/asset-cleanup-base.service';

/**
 * Service responsible for cleaning up old webhook events
 * Handles webhook events that have been processed or failed for too long
 */
@Injectable()
export class WebhookCleanupService extends AssetCleanupBaseService {
  // Default retention periods for webhook events (in days)
  private readonly defaultSuccessfulRetentionDays: number = 30;
  private readonly defaultFailedRetentionDays: number = 90;
  private readonly defaultPendingRetentionDays: number = 7;

  // Batch size for webhook deletion operations
  private readonly webhookBatchSize: number = 1000;

  /**
   * Clean up webhook events by status and retention period
   * Uses batch processing to avoid long-running transactions
   */
  public async cleanupWebhookEvents(
    successfulRetentionDays?: number,
    failedRetentionDays?: number,
    pendingRetentionDays?: number,
  ): Promise<{
    successfulCount: number;
    failedCount: number;
    pendingCount: number;
  }> {
    this.logger.log('Starting webhook events cleanup');

    try {
      // Use provided values or defaults
      const successfulDays =
        successfulRetentionDays ?? this.defaultSuccessfulRetentionDays;
      const failedDays = failedRetentionDays ?? this.defaultFailedRetentionDays;
      const pendingDays =
        pendingRetentionDays ?? this.defaultPendingRetentionDays;

      // Process each status type
      const successfulCount = await this.cleanupByStatus(
        WebhookProcessingStatus.PROCESSED,
        successfulDays,
      );

      const failedCount = await this.cleanupByStatus(
        WebhookProcessingStatus.FAILED,
        failedDays,
      );

      const pendingCount = await this.cleanupByStatus(
        WebhookProcessingStatus.PENDING,
        pendingDays,
      );

      const totalDeleted = successfulCount + failedCount + pendingCount;

      this.logger.log(
        `Webhook cleanup completed. Deleted: ${totalDeleted} events ` +
          `(Processed: ${successfulCount}, Failed: ${failedCount}, Pending: ${pendingCount})`,
      );

      return {
        successfulCount,
        failedCount,
        pendingCount,
      };
    } catch (error) {
      this.logger.error(
        `Error during webhook cleanup: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Clean up webhook events by status and retention period
   * Uses batch processing to avoid long-running transactions
   *
   * @param status - The webhook processing status to filter by
   * @param retentionDays - Number of days to retain events before deletion
   * @returns Number of deleted records
   */
  private async cleanupByStatus(
    status: WebhookProcessingStatus,
    retentionDays: number,
  ): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

    let totalDeleted = 0;
    let batchDeleted = 0;

    this.logger.debug(
      `Cleaning up ${status} webhook events older than ${retentionDays} days`,
    );

    try {
      do {
        // Find IDs to delete in batches to minimize memory usage
        const eventsToDelete = await this.prisma.webhookEvent.findMany({
          where: {
            status,
            createdAt: { lt: cutoffDate },
          },
          select: { id: true },
          take: this.webhookBatchSize,
        });

        if (eventsToDelete.length === 0) {
          break;
        }

        // Extract IDs for the deletion operation
        const ids = eventsToDelete.map((event) => event.id);

        // Delete the batch
        const result = await this.prisma.webhookEvent.deleteMany({
          where: {
            id: { in: ids },
          },
        });

        batchDeleted = result.count;
        totalDeleted += batchDeleted;

        this.logger.debug(
          `Deleted ${batchDeleted} ${status} webhook events older than ${retentionDays} days`,
        );

        // Continue until no more records match the criteria
      } while (batchDeleted > 0);

      if (totalDeleted > 0) {
        this.logger.log(
          `Completed cleanup of ${status} webhook events. Total deleted: ${totalDeleted}`,
        );
      } else {
        this.logger.debug(`No ${status} webhook events found for cleanup`);
      }

      return totalDeleted;
    } catch (error) {
      this.logger.error(
        `Error cleaning up ${status} webhook events: ${error.message}`,
        error.stack,
      );
      return 0;
    }
  }
}
