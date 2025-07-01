import { getErrorMessage } from '@/core/utils';
import { AssetStatusService } from '@/features/assets/services/asset-status.service';
import { WebhookEventService } from '@/features/webhook-event/webhook-event.service';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { HeadersLike } from '@mux/mux-node/core.mjs';
import { UnwrapWebhookEvent } from '@mux/mux-node/resources/webhooks.mjs';
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { AssetStatus, Prisma, WebhookProcessingStatus } from '@prisma/client';
import { MUX_EVENTS } from '../types/mux-events.enum';
import { eventRequiresAssetId } from './mux-event.utils';
import { MuxService } from './mux.service';

/**
 * Service to process Mux webhook events and update asset statuses.
 * This service handles events such as asset creation, readiness,
 * errors, and upload cancellation. It works seamlessly with our
 * lesson, promo video, and other asset workflows.
 */
@Injectable()
export class MuxWebhookService {
  private readonly logger: Logger = new Logger(MuxWebhookService.name);

  private readonly MAX_WEBHOOK_RETRIES = 5;
  private readonly WEBHOOK_TIMEOUT_MS = 30000; // 30 seconds
  private readonly MAX_PAYLOAD_SIZE = 1024 * 1024; // 1MB

  constructor(
    private readonly prisma: PrismaService,
    private readonly assetStatusService: AssetStatusService,
    private readonly muxService: MuxService,
    private readonly webhookEventService: WebhookEventService,
  ) {}

  /**
   * Process incoming Mux webhook events with essential production features
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: no
  public async handleWebhookEvent(
    payload: string,
    headers: HeadersLike,
  ): Promise<{ eventId: string; eventType: string }> {
    const startTime = Date.now();

    // Basic payload size validation
    if (payload.length > this.MAX_PAYLOAD_SIZE) {
      this.logger.warn(
        `Webhook payload exceeds size limit: ${payload.length} bytes`,
      );
      throw new BadRequestException(
        `Payload too large: ${payload.length} bytes`,
      );
    }

    const signature = headers['mux-signature'];

    if (!signature) {
      this.logger.warn('Missing MUX signature header');
      throw new UnauthorizedException('Missing MUX signature header');
    }
    let event: UnwrapWebhookEvent;
    try {
      this.logger.debug(
        `Processing webhook with headers: ${JSON.stringify(headers)}`,
      );
      event = this.muxService.unwrapWebhookEvent(payload, headers);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';

      if (errorMessage.includes('signature')) {
        this.logger.warn('Invalid webhook signature');
        throw new UnauthorizedException('Invalid webhook signature');
      }

      this.logger.error(`Error unwrapping webhook: ${errorMessage}`);
      throw new BadRequestException(`Invalid webhook payload: ${errorMessage}`);
    }

    const { type, id: eventId, data } = event;

    // Store the event in the database for idempotency
    const webhookEvent = await this.webhookEventService.createOrGetEvent(
      eventId,
      type,
      event,
    );

    // If the event has already been processed successfully, skip processing
    if (webhookEvent.status === WebhookProcessingStatus.PROCESSED) {
      this.logger.debug(
        `Webhook event ${eventId} already processed successfully`,
      );
      return { eventId, eventType: type };
    }

    // Check if event should be marked as failed due to too many attempts
    if (webhookEvent.attempts >= this.MAX_WEBHOOK_RETRIES) {
      await this.webhookEventService.updateEventStatus(
        webhookEvent.id,
        WebhookProcessingStatus.FAILED,
        `Event ${eventId} exceeded maximum retry attempts (${this.MAX_WEBHOOK_RETRIES})`,
      );
      this.logger.error(
        `Webhook event ${eventId} exceeded maximum retry attempts`,
      );
      throw new BadRequestException(
        `Event ${eventId} exceeded maximum retry attempts`,
      );
    }

    // Not all webhook events will have a passthrough with assetId
    // Only require assetId for events that are related to specific assets
    const assetId = (data as { passthrough?: string }).passthrough;

    // Check if this event type requires an assetId
    const requiresAssetId = eventRequiresAssetId(type);

    if (requiresAssetId && !assetId) {
      // Some upload events (e.g., video.upload.asset_created) can legitimately lack passthrough.
      if (type === MUX_EVENTS.UPLOAD_ASSET_CREATED) {
        this.logger.warn(
          `No assetId in passthrough for ${type}. This is expected in some cases; marking event as processed without side-effects.`,
        );

        await this.webhookEventService.updateEventStatus(
          webhookEvent.id,
          WebhookProcessingStatus.PROCESSED,
          'No assetId (skipped)',
        );

        return { eventId, eventType: type };
      }

      await this.webhookEventService.updateEventStatus(
        webhookEvent.id,
        WebhookProcessingStatus.FAILED,
        'Missing assetId in Mux webhook passthrough for asset-related event',
      );
      this.logger.warn(
        `Missing assetId in Mux webhook passthrough for event type: ${type}`,
      );
      throw new BadRequestException(
        'Missing assetId in Mux webhook passthrough for asset-related event',
      );
    }

    // If the event doesn't require an assetId, we can proceed without it
    if (!(requiresAssetId || assetId)) {
      this.logger.debug(`Processing non-asset related event: ${type}`);

      // Mark as processed since we don't need to do anything with it
      await this.webhookEventService.updateEventStatus(
        webhookEvent.id,
        WebhookProcessingStatus.PROCESSED,
        undefined, // No error message for successful processing
        undefined, // No transaction needed for non-asset events
      );

      return { eventId, eventType: type };
    }

    // Check if the asset exists
    const asset = await this.prisma.asset.findUnique({
      where: { id: assetId },
      select: { id: true, status: true },
    });

    if (!asset) {
      await this.webhookEventService.updateEventStatus(
        webhookEvent.id,
        WebhookProcessingStatus.FAILED,
        `Received webhook for non-existent asset: ${assetId}`,
      );
      this.logger.warn(`Received webhook for non-existent asset: ${assetId}`);
      throw new BadRequestException(`Asset not found: ${assetId}`);
    }

    // Check if the event has already been effectively processed (asset state matches expected end state)
    if (
      (type === MUX_EVENTS.ASSET_READY && asset.status === AssetStatus.READY) ||
      (type === MUX_EVENTS.ASSET_ERRORED && asset.status === AssetStatus.FAILED)
    ) {
      await this.webhookEventService.updateEventStatus(
        webhookEvent.id,
        WebhookProcessingStatus.PROCESSED,
        `Event ${type} already reflected in asset state for ${assetId}`,
      );
      this.logger.debug(`Event ${type} already processed for asset ${assetId}`);
      return { eventId, eventType: type };
    }

    this.logger.debug(`Processing Mux event ${type} for asset ${assetId}`);
    try {
      if (!assetId) {
        throw new Error('Asset ID is required but not provided');
      }

      await this.prisma.$transaction(
        async (tx) => {
          // Process the event based on its type
          switch (type) {
            case MUX_EVENTS.ASSET_CREATED:
            case MUX_EVENTS.UPLOAD_ASSET_CREATED:
              await this.handleAssetCreated(assetId, data, tx);
              break;
            case MUX_EVENTS.ASSET_READY:
              await this.handleAssetReady(assetId, data, tx);
              break;
            case MUX_EVENTS.ASSET_ERRORED:
            case MUX_EVENTS.UPLOAD_ERRORED:
              await this.handleAssetError(assetId, data, tx);
              break;
            case MUX_EVENTS.UPLOAD_CANCELLED:
              await this.handleUploadCancelled(assetId, tx);
              break;
            case MUX_EVENTS.ASSET_DELETED:
              // Handle asset deletion if needed
              this.logger.debug(`Asset ${assetId} deleted in Mux`);
              break;
            default:
              this.logger.debug(`Unhandled Mux event type: ${type}`);
          }

          // Mark the webhook event as processed
          await this.webhookEventService.updateEventStatus(
            webhookEvent.id,
            WebhookProcessingStatus.PROCESSED,
            undefined, // Use undefined instead of null for optional parameter
            tx,
          );
        },
        {
          maxWait: 10000,
          timeout: this.WEBHOOK_TIMEOUT_MS,
        },
      );

      const processingTime = Date.now() - startTime;
      this.logger.log(
        `Webhook ${eventId} processed successfully in ${processingTime}ms`,
      );

      return { eventId, eventType: type };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      const errorStack = error instanceof Error ? error.stack : undefined;
      const processingTime = Date.now() - startTime;

      // Update the webhook event status to failed
      await this.webhookEventService.updateEventStatus(
        webhookEvent.id,
        WebhookProcessingStatus.FAILED,
        errorMessage,
      );

      this.logger.error(
        `Error processing webhook event ${type} for asset ${assetId} in ${processingTime}ms: ${errorMessage}`,
        errorStack,
      );
      throw new InternalServerErrorException(
        `Failed to process webhook: ${errorMessage}`,
      );
    }
  }

  /**
   * Handles the asset created event from Mux.
   *
   * @param assetId - The local asset ID.
   * @param data - The webhook event data.
   * @param tx - Optional transaction client for atomic operations.
   * @returns A promise that resolves when the asset is updated.
   */
  private async handleAssetCreated(
    assetId: string,
    // biome-ignore lint/suspicious/noExplicitAny: <explanation>
    data: Record<string, any>,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    const client = tx || this.prisma;

    // Update status using centralized service for transition validation
    await this.assetStatusService.updateStatus(
      assetId,
      AssetStatus.PROCESSING,
      { muxAssetId: data.id },
      client,
    );

    // Store muxAssetId column separately
    await client.asset.update({
      where: { id: assetId },
      data: { muxAssetId: data.id },
    });

    this.logger.debug(`Asset ${assetId} created in Mux with ID ${data.id}`);
  }

  /**
   * Handles the asset ready event from Mux.
   *
   * @param assetId - The local asset ID.
   * @param data - The webhook event data.
   * @param tx - Optional transaction client for atomic operations.
   * @returns A promise that resolves when the asset is updated.
   */
  private async handleAssetReady(
    assetId: string,
    // biome-ignore lint/suspicious/noExplicitAny: <explanation>
    data: Record<string, any>,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    if (!data) {
      this.logger.warn(`Missing data in MUX payload for asset ${assetId}`);
      return;
    }

    if (!data.id) {
      this.logger.warn(`Missing MUX asset ID in payload for asset ${assetId}`);
      return;
    }

    if (!data.playback_ids || data.playback_ids.length === 0) {
      this.logger.warn(`No playback IDs for asset ${assetId}`);
      return;
    }
    const playbackId: string = data.playback_ids[0].id;
    const duration: number = Math.round(data.duration || 0);

    let dimensions: { width: number; height: number } | null = null;
    if (data.aspect_ratio) {
      try {
        const [widthStr, heightStr] = data.aspect_ratio.split(':');
        const width = Number.parseInt(widthStr, 10);
        const height = Number.parseInt(heightStr, 10);

        if (
          !(Number.isNaN(width) || Number.isNaN(height)) &&
          width > 0 &&
          height > 0
        ) {
          dimensions = { width, height };
        } else {
          this.logger.warn(
            `Invalid aspect ratio values for asset ${assetId}: ${data.aspect_ratio}`,
          );
        }
      } catch (error) {
        this.logger.warn(
          `Error parsing aspect ratio for asset ${assetId}: ${getErrorMessage(error)}`,
        );
      }
    }

    const client = tx || this.prisma;

    // Apply status transition first (ensures validation & metadata merge)
    await this.assetStatusService.updateStatus(
      assetId,
      AssetStatus.READY,
      {
        muxAssetId: data.id,
        muxPlaybackId: playbackId,
        aspectRatio: data.aspect_ratio,
        muxReadyAt: new Date().toISOString(),
      },
      client,
    );

    // Update additional fields that are outside metadata
    await client.asset.update({
      where: { id: assetId },
      data: {
        muxAssetId: data.id,
        muxPlaybackId: playbackId,
        duration,
        dimensions: dimensions || undefined,
      },
    });

    // Update downstream relations
    await this.assetStatusService.updateRelations(assetId, client);

    this.logger.debug(
      `Asset ${assetId} is ready with playback ID ${playbackId}`,
    );
  }

  /**
   * Handles the asset error event from Mux.
   *
   * @param assetId - The local asset ID.
   * @param data - The webhook event data.
   * @param tx - Optional transaction client for atomic operations.
   * @returns A promise that resolves when the asset is updated.
   */
  private async handleAssetError(
    assetId: string,
    // biome-ignore lint/suspicious/noExplicitAny: <explanation>
    data: Record<string, any>,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    const client = tx || this.prisma;
    await this.assetStatusService.updateStatus(
      assetId,
      AssetStatus.FAILED,
      {
        muxError: data.errors || data.messages || 'Unknown error',
        errorMessage: data.messages || [],
        errorTimestamp: new Date().toISOString(),
      },
      client,
    );
    this.logger.error(
      `Mux asset error for ${assetId}: ${JSON.stringify(data.errors || data.messages || 'Unknown error')}`,
    );
  }

  /**
   * Handles the upload cancelled event from Mux.
   *
   * @param assetId - The local asset ID.
   * @param tx - Optional transaction client for atomic operations.
   * @returns A promise that resolves when the asset is updated.
   */
  private async handleUploadCancelled(
    assetId: string,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    const client = tx || this.prisma;
    await this.assetStatusService.updateStatus(
      assetId,
      AssetStatus.FAILED,
      {
        muxError: 'Upload cancelled',
        cancelledAt: new Date().toISOString(),
      },
      client,
    );
    this.logger.log(`Mux upload cancelled for asset ${assetId}`);
  }
}
