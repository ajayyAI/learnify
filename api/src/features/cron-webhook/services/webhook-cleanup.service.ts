import { getErrorMessage, getErrorStack } from '@/core/utils';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { WebhookProcessingStatus } from '@prisma/client';

/**
 * Service responsible for cleaning up old webhook events
 * Implements industry-standard retention policies and batch processing
 */
@Injectable()
export class WebhookCleanupService {
  private readonly logger = new Logger(WebhookCleanupService.name);

  // Default retention periods in days
  private readonly defaultSuccessfulRetentionDays: number = 30;
  private readonly defaultFailedRetentionDays: number = 90;
  private readonly defaultPendingRetentionDays: number = 7;

  // Batch size for deletion operations to avoid long-running transactions
  private readonly batchSize: number = 1000;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Scheduled task to clean up old webhook events
   * Runs daily at 2:00 AM to minimize impact on system performance
   */
  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async cleanupOldWebhookEvents(): Promise<void> {
    this.logger.log('Starting scheduled webhook event cleanup');

    try {
      // Get retention periods from configuration or use defaults
      const successfulRetentionDays = this.configService.get<number>(
        'WEBHOOK_SUCCESSFUL_RETENTION_DAYS',
        this.defaultSuccessfulRetentionDays,
      );

      const failedRetentionDays = this.configService.get<number>(
        'WEBHOOK_FAILED_RETENTION_DAYS',
        this.defaultFailedRetentionDays,
      );

      const pendingRetentionDays = this.configService.get<number>(
        'WEBHOOK_PENDING_RETENTION_DAYS',
        this.defaultPendingRetentionDays,
      );

      // Process each status type separately to manage database load
      await this.cleanupByStatus(
        WebhookProcessingStatus.PROCESSED,
        successfulRetentionDays,
      );

      await this.cleanupByStatus(
        WebhookProcessingStatus.FAILED,
        failedRetentionDays,
      );

      await this.cleanupByStatus(
        WebhookProcessingStatus.PENDING,
        pendingRetentionDays,
      );

      this.logger.log('Webhook event cleanup completed successfully');
    } catch (error) {
      this.logger.error(
        `Error during webhook event cleanup: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
    }
  }

  /**
   * Manually trigger webhook cleanup with custom retention periods
   * Useful for administrative operations or testing
   *
   * @param successfulRetentionDays - Days to retain successfully processed events
   * @param failedRetentionDays - Days to retain failed events
   * @param pendingRetentionDays - Days to retain pending events
   * @returns Object containing the number of deleted events
   */
  async manualCleanup(
    successfulRetentionDays?: number,
    failedRetentionDays?: number,
    pendingRetentionDays?: number,
  ): Promise<{ deletedCount: number }> {
    let totalDeleted = 0;
    let processedCount = 0;
    let failedCount = 0;
    let pendingCount = 0;

    try {
      // Use provided values or defaults
      const successfulDays =
        successfulRetentionDays ?? this.defaultSuccessfulRetentionDays;
      const failedDays = failedRetentionDays ?? this.defaultFailedRetentionDays;
      const pendingDays =
        pendingRetentionDays ?? this.defaultPendingRetentionDays;

      // Process each status type
      processedCount = await this.cleanupByStatus(
        WebhookProcessingStatus.PROCESSED,
        successfulDays,
      );

      failedCount = await this.cleanupByStatus(
        WebhookProcessingStatus.FAILED,
        failedDays,
      );

      pendingCount = await this.cleanupByStatus(
        WebhookProcessingStatus.PENDING,
        pendingDays,
      );

      totalDeleted = processedCount + failedCount + pendingCount;

      this.logger.log(
        `Manual webhook cleanup completed. Deleted: ${totalDeleted} events ` +
          `(Processed: ${processedCount}, Failed: ${failedCount}, Pending: ${pendingCount})`,
      );
    } catch (error: unknown) {
      this.logger.error(
        `Error during manual webhook cleanup: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      throw error;
    }

    return { deletedCount: totalDeleted };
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

    do {
      // Find IDs to delete in batches to minimize memory usage
      const eventsToDelete = await this.prisma.webhookEvent.findMany({
        where: {
          status,
          createdAt: { lt: cutoffDate },
        },
        select: { id: true },
        take: this.batchSize,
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

    this.logger.log(
      `Completed cleanup of ${status} webhook events. Total deleted: ${totalDeleted}`,
    );

    return totalDeleted;
  }
}
