import { getErrorMessage } from '@/core/utils';
import { AssetStatusService } from '@/features/assets/services/asset-status.service';
import { WebhookEventService } from '@/features/webhook-event/webhook-event.service';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { Injectable, Logger } from '@nestjs/common';
import { Prisma, WebhookProcessingStatus } from '@prisma/client';
import { MUX_EVENTS } from '../types/mux-events.enum';
import { eventRequiresAssetId } from './mux-event.utils';

/**
 * Interface for webhook events that can be retried
 */
export interface RetryableWebhookEvent {
  id: string;
  event: string;
  payload: string;
  attempts: number;
  lastAttemptAt: Date | null;
  errorMessage: string | null;
}

/**
 * Interface for retry operation results
 */
export interface RetryResult {
  success: boolean;
  error?: string;
  eventId: string;
  attempts: number;
}

/**
 * Interface for batch retry results
 */
export interface BatchRetryResult {
  processed: number;
  failed: number;
  results: RetryResult[];
  totalDuration: number;
}

/**
 * Configuration for retry behavior
 */
export interface RetryConfig {
  maxAttempts: number;
  baseDelayMs: number;
  maxDelayMs: number;
  batchSize: number;
}

/**
 * Parsed webhook payload for type safety
 */
interface ParsedWebhookPayload {
  type: string;
  data: {
    passthrough?: string;
    id?: string;
    playback_ids?: Array<{ id: string }>;
    duration?: number;
    aspect_ratio?: string;
    errors?: unknown;
    messages?: unknown;
  };
}

/**
 * Service dedicated to handling Mux webhook retry logic with exponential backoff
 * Provides type-safe retry operations with comprehensive error handling
 */
@Injectable()
export class MuxWebhookRetryService {
  private readonly logger = new Logger(MuxWebhookRetryService.name);

  private readonly defaultConfig: RetryConfig = {
    maxAttempts: 5,
    baseDelayMs: 30000, // 30 seconds
    maxDelayMs: 1800000, // 30 minutes
    batchSize: 50,
  };

  constructor(
    private readonly prisma: PrismaService,
    private readonly assetStatusService: AssetStatusService,
    private readonly webhookEventService: WebhookEventService,
  ) {}

  /**
   * Retry all failed Mux webhook events with exponential backoff
   */
  async retryFailedWebhookEvents(
    config: Partial<RetryConfig> = {},
  ): Promise<BatchRetryResult> {
    const startTime = Date.now();
    const retryConfig = { ...this.defaultConfig, ...config };

    this.logger.log('Starting failed webhook events retry job');

    try {
      // Get failed Mux webhook events that are eligible for retry
      const failedEvents = await this.getEligibleFailedEvents(
        retryConfig.maxAttempts,
        retryConfig.batchSize,
      );

      this.logger.debug(
        `Found ${failedEvents.length} failed Mux webhook events to retry`,
      );

      if (failedEvents.length === 0) {
        return {
          processed: 0,
          failed: 0,
          results: [],
          totalDuration: Date.now() - startTime,
        };
      }

      // Process retries in parallel for better performance
      const retryPromises = failedEvents.map((event) =>
        this.retryWebhookEvent(event, retryConfig),
      );

      const results = await Promise.allSettled(retryPromises);

      // Process results and extract statistics
      const retryResults: RetryResult[] = [];
      let processed = 0;
      let failed = 0;

      for (const result of results) {
        if (result.status === 'fulfilled') {
          retryResults.push(result.value);
          if (result.value.success) {
            processed++;
          } else {
            failed++;
          }
        } else {
          failed++;
          this.logger.error(`Unexpected error in retry: ${result.reason}`);
        }
      }

      const totalDuration = Date.now() - startTime;

      this.logger.log(
        `Webhook retry job completed: ${processed} processed, ${failed} failed in ${totalDuration}ms`,
      );

      return {
        processed,
        failed,
        results: retryResults,
        totalDuration,
      };
    } catch (error) {
      const totalDuration = Date.now() - startTime;
      this.logger.error(
        `Error in webhook retry job: ${getErrorMessage(error)}`,
      );

      return {
        processed: 0,
        failed: 0,
        results: [],
        totalDuration,
      };
    }
  }

  /**
   * Retry a specific webhook event by ID
   */
  async retryWebhookEventById(
    eventId: string,
    config: Partial<RetryConfig> = {},
  ): Promise<RetryResult> {
    const retryConfig = { ...this.defaultConfig, ...config };

    try {
      const event = await this.webhookEventService.findById(eventId);

      if (!event) {
        return {
          success: false,
          error: 'Webhook event not found',
          eventId,
          attempts: 0,
        };
      }

      if (event.status === WebhookProcessingStatus.PROCESSED) {
        return {
          success: true,
          error: 'Event already processed',
          eventId,
          attempts: event.attempts,
        };
      }

      if (event.attempts >= retryConfig.maxAttempts) {
        return {
          success: false,
          error: 'Maximum retry attempts exceeded',
          eventId,
          attempts: event.attempts,
        };
      }

      return await this.retryWebhookEvent(
        event as RetryableWebhookEvent,
        retryConfig,
      );
    } catch (error) {
      this.logger.error(
        `Error retrying webhook event ${eventId}: ${getErrorMessage(error)}`,
      );
      return {
        success: false,
        error: getErrorMessage(error),
        eventId,
        attempts: 0,
      };
    }
  }

  /**
   * Get eligible failed events for retry
   */
  private async getEligibleFailedEvents(
    maxAttempts: number,
    limit: number,
  ): Promise<RetryableWebhookEvent[]> {
    const failedEvents = await this.webhookEventService.getFailedEvents(
      'video.', // Mux events start with 'video.'
      limit,
      maxAttempts,
    );

    // Filter events that are eligible for retry based on exponential backoff
    const eligibleEvents: RetryableWebhookEvent[] = [];

    for (const event of failedEvents) {
      if (this.shouldRetryEvent(event.attempts, event.lastAttemptAt)) {
        eligibleEvents.push({
          id: event.id,
          event: event.event,
          payload: event.payload,
          attempts: event.attempts,
          lastAttemptAt: event.lastAttemptAt,
          errorMessage: event.errorMessage,
        });
      }
    }

    return eligibleEvents;
  }

  /**
   * Retry a specific webhook event with proper error handling
   */
  private async retryWebhookEvent(
    event: RetryableWebhookEvent,
    config: RetryConfig,
  ): Promise<RetryResult> {
    const startTime = Date.now();

    try {
      this.logger.debug(
        `Retrying webhook event ${event.id} (attempt ${event.attempts + 1}/${config.maxAttempts})`,
      );

      // Parse and validate the stored payload
      const payload = this.parseWebhookPayload(event.payload);

      if (!payload) {
        await this.markEventAsFailed(
          event.id,
          'Invalid webhook payload format',
        );
        return {
          success: false,
          error: 'Invalid webhook payload format',
          eventId: event.id,
          attempts: event.attempts + 1,
        };
      }

      // Validate asset ID requirement
      const assetId = payload.data.passthrough;
      if (!assetId && eventRequiresAssetId(payload.type)) {
        await this.markEventAsFailed(event.id, 'Missing required asset ID');
        return {
          success: false,
          error: 'Missing required asset ID',
          eventId: event.id,
          attempts: event.attempts + 1,
        };
      }

      // Process the webhook event
      await this.processWebhookEvent(event.id, payload, assetId);

      const duration = Date.now() - startTime;
      this.logger.log(
        `Successfully retried webhook event ${event.id} in ${duration}ms`,
      );

      return {
        success: true,
        eventId: event.id,
        attempts: event.attempts + 1,
      };
    } catch (error) {
      const errorMessage = getErrorMessage(error);
      const duration = Date.now() - startTime;

      this.logger.error(
        `Failed to retry webhook event ${event.id} in ${duration}ms: ${errorMessage}`,
      );

      await this.markEventAsFailed(event.id, errorMessage);

      return {
        success: false,
        error: errorMessage,
        eventId: event.id,
        attempts: event.attempts + 1,
      };
    }
  }

  /**
   * Process a webhook event based on its type
   */
  private async processWebhookEvent(
    eventId: string,
    payload: ParsedWebhookPayload,
    assetId?: string,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      switch (payload.type) {
        case MUX_EVENTS.ASSET_CREATED:
        case MUX_EVENTS.UPLOAD_ASSET_CREATED:
          if (assetId) {
            await this.handleAssetCreated(assetId, payload.data, tx);
          }
          break;
        case MUX_EVENTS.ASSET_READY:
          if (assetId) {
            await this.handleAssetReady(assetId, payload.data, tx);
          }
          break;
        case MUX_EVENTS.ASSET_ERRORED:
        case MUX_EVENTS.UPLOAD_ERRORED:
          if (assetId) {
            await this.handleAssetError(assetId, payload.data, tx);
          }
          break;
        case MUX_EVENTS.UPLOAD_CANCELLED:
          if (assetId) {
            await this.handleUploadCancelled(assetId, tx);
          }
          break;
        default:
          this.logger.debug(`Unhandled retry event type: ${payload.type}`);
      }

      // Mark as processed
      await this.webhookEventService.updateEventStatus(
        eventId,
        WebhookProcessingStatus.PROCESSED,
        undefined,
        tx,
      );
    });
  }

  /**
   * Handle asset created event
   */
  private async handleAssetCreated(
    assetId: string,
    data: ParsedWebhookPayload['data'],
    tx: Prisma.TransactionClient,
  ): Promise<void> {
    await this.assetStatusService.updateStatus(
      assetId,
      'PROCESSING',
      { muxAssetId: data.id },
      tx,
    );

    if (data.id) {
      await tx.asset.update({
        where: { id: assetId },
        data: { muxAssetId: data.id },
      });
    }

    this.logger.debug(`Asset ${assetId} created in Mux with ID ${data.id}`);
  }

  /**
   * Handle asset ready event
   */
  private async handleAssetReady(
    assetId: string,
    data: ParsedWebhookPayload['data'],
    tx: Prisma.TransactionClient,
  ): Promise<void> {
    if (!data.id || !data.playback_ids || data.playback_ids.length === 0) {
      this.logger.warn(`Incomplete data for asset ready event: ${assetId}`);
      return;
    }

    const playbackId = data.playback_ids[0].id;
    const duration = Math.round(data.duration || 0);

    let dimensions: { width: number; height: number } | null = null;
    if (data.aspect_ratio) {
      try {
        const [widthStr, heightStr] = data.aspect_ratio.split(':');
        const width = Number.parseInt(widthStr, 10);
        const height = Number.parseInt(heightStr, 10);

        if (
          !Number.isNaN(width) &&
          !Number.isNaN(height) &&
          width > 0 &&
          height > 0
        ) {
          dimensions = { width, height };
        }
      } catch {
        this.logger.warn(
          `Invalid aspect ratio for asset ${assetId}: ${data.aspect_ratio}`,
        );
      }
    }

    await this.assetStatusService.updateStatus(
      assetId,
      'READY',
      {
        muxAssetId: data.id,
        muxPlaybackId: playbackId,
        aspectRatio: data.aspect_ratio,
        muxReadyAt: new Date().toISOString(),
      },
      tx,
    );

    await tx.asset.update({
      where: { id: assetId },
      data: {
        muxAssetId: data.id,
        muxPlaybackId: playbackId,
        duration,
        dimensions: dimensions || undefined,
      },
    });

    await this.assetStatusService.updateRelations(assetId, tx);

    this.logger.debug(
      `Asset ${assetId} is ready with playback ID ${playbackId}`,
    );
  }

  /**
   * Handle asset error event
   */
  private async handleAssetError(
    assetId: string,
    data: ParsedWebhookPayload['data'],
    tx: Prisma.TransactionClient,
  ): Promise<void> {
    const errorDetails = data.errors ?? data.messages ?? 'Unknown error';

    await this.assetStatusService.updateStatus(
      assetId,
      'FAILED',
      {
        muxError: errorDetails,
        errorMessage: data.messages ?? [],
        errorTimestamp: new Date().toISOString(),
      },
      tx,
    );

    this.logger.error(
      `Mux asset error for ${assetId}: ${JSON.stringify(errorDetails)}`,
    );
  }

  /**
   * Handle upload cancelled event
   */
  private async handleUploadCancelled(
    assetId: string,
    tx: Prisma.TransactionClient,
  ): Promise<void> {
    await this.assetStatusService.updateStatus(
      assetId,
      'FAILED',
      {
        muxError: 'Upload cancelled',
        cancelledAt: new Date().toISOString(),
      },
      tx,
    );

    this.logger.log(`Mux upload cancelled for asset ${assetId}`);
  }

  /**
   * Parse webhook payload with proper error handling
   */
  private parseWebhookPayload(
    payloadString: string,
  ): ParsedWebhookPayload | null {
    try {
      const parsed = JSON.parse(payloadString);

      if (!parsed.type || typeof parsed.type !== 'string') {
        this.logger.error('Invalid webhook payload: missing or invalid type');
        return null;
      }

      return {
        type: parsed.type,
        data: parsed.data || {},
      };
    } catch (error) {
      this.logger.error(
        `Failed to parse webhook payload: ${getErrorMessage(error)}`,
      );
      return null;
    }
  }

  /**
   * Check if an event should be retried based on exponential backoff
   */
  private shouldRetryEvent(
    attempts: number,
    lastAttemptAt: Date | null,
  ): boolean {
    if (!lastAttemptAt) return true;

    const backoffDelayMs = this.calculateBackoffDelay(attempts);
    const nextRetryTime = lastAttemptAt.getTime() + backoffDelayMs;

    return Date.now() >= nextRetryTime;
  }

  /**
   * Calculate exponential backoff delay for webhook retries
   */
  private calculateBackoffDelay(attempts: number): number {
    const exponentialDelay = this.defaultConfig.baseDelayMs * 2 ** attempts;
    return Math.min(exponentialDelay, this.defaultConfig.maxDelayMs);
  }

  /**
   * Mark a webhook event as failed
   */
  private async markEventAsFailed(
    eventId: string,
    errorMessage: string,
  ): Promise<void> {
    await this.webhookEventService.updateEventStatus(
      eventId,
      WebhookProcessingStatus.FAILED,
      errorMessage,
    );
  }

  /**
   * Get retry statistics for monitoring
   */
  async getRetryStatistics(timeRangeHours = 24): Promise<{
    totalRetries: number;
    successfulRetries: number;
    failedRetries: number;
    averageAttempts: number;
  }> {
    const since = new Date(Date.now() - timeRangeHours * 60 * 60 * 1000);

    try {
      const retryEvents = await this.prisma.webhookEvent.findMany({
        where: {
          event: { startsWith: 'video.' },
          attempts: { gt: 1 },
          lastAttemptAt: { gte: since },
        },
        select: {
          attempts: true,
          status: true,
        },
      });

      const totalRetries = retryEvents.length;
      const successfulRetries = retryEvents.filter(
        (e) => e.status === WebhookProcessingStatus.PROCESSED,
      ).length;
      const failedRetries = totalRetries - successfulRetries;

      const averageAttempts =
        totalRetries > 0
          ? retryEvents.reduce((sum, e) => sum + e.attempts, 0) / totalRetries
          : 0;

      return {
        totalRetries,
        successfulRetries,
        failedRetries,
        averageAttempts: Math.round(averageAttempts * 100) / 100,
      };
    } catch (error) {
      this.logger.error(
        `Error getting retry statistics: ${getErrorMessage(error)}`,
      );
      return {
        totalRetries: 0,
        successfulRetries: 0,
        failedRetries: 0,
        averageAttempts: 0,
      };
    }
  }
}
