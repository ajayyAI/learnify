import { createHmac } from "node:crypto";
import { AppConfigService } from "@/core/config/config.service";
import { AssetStatusService } from "@/features/assets/services/asset-status.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable, Logger, UnauthorizedException } from "@nestjs/common";
import { AssetStatus } from "@prisma/client";
import { MuxWebhookDto } from "../dto/mux.dto";
import { MUX_EVENTS } from "../types";

/**
 * Service to process Mux webhook events and update asset statuses.
 * This service handles events such as asset creation, readiness,
 * errors, and upload cancellation. It works seamlessly with our
 * lesson, promo video, and other asset workflows.
 */
@Injectable()
export class MuxWebhookService {
  private readonly logger: Logger = new Logger(MuxWebhookService.name);
  private readonly webhookSecret: string;
  private readonly MAX_SIGNATURE_AGE: number = 5 * 60 * 1000; // 5 minutes

  constructor(
    private readonly configService: AppConfigService,
    private readonly prisma: PrismaService,
    private readonly assetStatusService: AssetStatusService,
  ) {
    this.webhookSecret = this.configService.get("MUX_WEBHOOK_SECRET");
    if (!this.webhookSecret) {
      this.logger.warn("MUX_WEBHOOK_SECRET environment variable is not set");
    }
  }

  /**
   * Verifies the webhook signature from Mux.
   *
   * @param body - The webhook payload.
   * @param signatureHeader - The signature header from the request.
   * @returns True if the signature is valid, false otherwise.
   */
  public verifyWebhookSignature(
    body: unknown,
    signatureHeader: string,
  ): boolean {
    try {
      if (!(this.webhookSecret && signatureHeader)) {
        this.logger.warn("Missing webhook secret or signature");
        return false;
      }
      const parts = signatureHeader.split(",");
      if (parts.length !== 2) {
        this.logger.warn("Invalid signature format");
        return false;
      }
      const timestampStr = parts[0];
      const signatureStr = parts[1];
      if (!(timestampStr.startsWith("t=") && signatureStr.startsWith("v1="))) {
        this.logger.warn("Invalid signature components");
        return false;
      }
      const timestamp = timestampStr.replace("t=", "");
      const signature = signatureStr.replace("v1=", "");
      const timestampMs = Number.parseInt(timestamp, 10) * 1000;
      const now = Date.now();
      if (Math.abs(now - timestampMs) > this.MAX_SIGNATURE_AGE) {
        this.logger.warn(
          `Webhook timestamp too old: ${new Date(timestampMs).toISOString()}`,
        );
        return false;
      }
      const signedPayload = `${timestamp}.${JSON.stringify(body)}`;
      const expectedSignature = createHmac("sha256", this.webhookSecret)
        .update(signedPayload)
        .digest("hex");
      return signature === expectedSignature;
    } catch (error) {
      this.logger.error(
        `Error verifying webhook signature: ${error.message}`,
        error.stack,
      );
      return false;
    }
  }

  /**
   * Handles an incoming Mux webhook event.
   *
   * @param event - The Mux webhook event data.
   * @param signature - The signature header from the webhook request.
   * @returns A promise that resolves when the event is processed.
   * @throws UnauthorizedException if the webhook signature is invalid.
   */
  public async handleWebhookEvent(
    event: MuxWebhookDto,
    signature: string,
  ): Promise<void> {
    if (!this.verifyWebhookSignature(event, signature)) {
      this.logger.warn("Invalid webhook signature");
      throw new UnauthorizedException("Invalid webhook signature");
    }
    const { type, data } = event;
    const assetId: string = data?.passthrough;
    if (!assetId) {
      this.logger.warn("Missing assetId in Mux webhook passthrough");
      return;
    }
    const asset = await this.prisma.asset.findUnique({
      where: { id: assetId },
      select: { id: true, status: true },
    });
    if (!asset) {
      this.logger.warn(`Received webhook for non-existent asset: ${assetId}`);
      return;
    }

    if (
      (type === MUX_EVENTS.ASSET_READY && asset.status === AssetStatus.READY) ||
      (type === MUX_EVENTS.ASSET_ERRORED && asset.status === AssetStatus.FAILED)
    ) {
      this.logger.debug(`Event ${type} already processed for asset ${assetId}`);
      return;
    }

    this.logger.debug(`Handling Mux event ${type} for asset ${assetId}`);
    try {
      switch (type) {
        case MUX_EVENTS.UPLOAD_ASSET_CREATED:
          await this.handleAssetCreated(assetId, data);
          break;
        case MUX_EVENTS.ASSET_READY:
          await this.handleAssetReady(assetId, data);
          break;
        case MUX_EVENTS.ASSET_ERRORED:
          await this.handleAssetError(assetId, data);
          break;
        case MUX_EVENTS.UPLOAD_CANCELLED:
          await this.handleUploadCancelled(assetId);
          break;
        default:
          this.logger.debug(`Unhandled Mux event type: ${type}`);
      }
    } catch (error) {
      this.logger.error(
        `Error processing webhook event ${type} for asset ${assetId}: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Handles the asset created event from Mux.
   *
   * @param assetId - The local asset ID.
   * @param data - The webhook event data.
   * @returns A promise that resolves when the asset is updated.
   */
  private async handleAssetCreated(
    assetId: string,
    data: MuxWebhookDto["data"],
  ): Promise<void> {
    await this.prisma.asset.update({
      where: { id: assetId },
      data: {
        muxAssetId: data.id,
        status: AssetStatus.PROCESSING,
      },
    });
    this.logger.debug(`Asset ${assetId} created in Mux with ID ${data.id}`);
  }

  /**
   * Handles the asset ready event from Mux.
   *
   * @param assetId - The local asset ID.
   * @param data - The webhook event data.
   * @returns A promise that resolves when the asset is updated.
   */
  private async handleAssetReady(
    assetId: string,
    data: MuxWebhookDto["data"],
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
        const [widthStr, heightStr] = data.aspect_ratio.split(":");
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
          `Error parsing aspect ratio for asset ${assetId}: ${error.message}`,
        );
      }
    }

    // Retrieve current metadata and default to empty object if not present.
    const assetRecord = await this.prisma.asset.findUnique({
      where: { id: assetId },
      select: { metadata: true },
    });
    const existingMetadata: Record<string, unknown> =
      assetRecord &&
      typeof assetRecord.metadata === "object" &&
      assetRecord.metadata !== null
        ? (assetRecord.metadata as Record<string, unknown>)
        : {};

    await this.prisma.$transaction(async (tx) => {
      await tx.asset.update({
        where: { id: assetId },
        data: {
          status: AssetStatus.READY,
          muxAssetId: data.id,
          muxPlaybackId: playbackId,
          duration,
          dimensions: dimensions || undefined,
          metadata: {
            ...existingMetadata,
            muxAssetId: data.id,
            muxPlaybackId: playbackId,
            aspectRatio: data.aspect_ratio,
            muxReadyAt: new Date().toISOString(),
          },
        },
      });

      await this.assetStatusService.updateRelations(assetId, tx);

      this.logger.debug(
        `Asset ${assetId} is ready with playback ID ${playbackId}`,
      );
    });
  }

  /**
   * Handles the asset error event from Mux.
   *
   * @param assetId - The local asset ID.
   * @param data - The webhook event data.
   * @returns A promise that resolves when the asset is updated.
   */
  private async handleAssetError(
    assetId: string,
    data: MuxWebhookDto["data"],
  ): Promise<void> {
    await this.prisma.asset.update({
      where: { id: assetId },
      data: {
        status: AssetStatus.FAILED,
        metadata: {
          muxError: data.errors || data.messages || "Unknown error",
          errorMessage: data.messages || [],
          errorTimestamp: new Date().toISOString(),
        },
      },
    });
    this.logger.error(
      `Mux asset error for ${assetId}: ${JSON.stringify(data.errors || data.messages || "Unknown error")}`,
    );
  }

  /**
   * Handles the upload cancelled event from Mux.
   *
   * @param assetId - The local asset ID.
   * @returns A promise that resolves when the asset is updated.
   */
  private async handleUploadCancelled(assetId: string): Promise<void> {
    await this.prisma.asset.update({
      where: { id: assetId },
      data: {
        status: AssetStatus.FAILED,
        metadata: {
          muxError: "Upload cancelled",
          cancelledAt: new Date().toISOString(),
        },
      },
    });
    this.logger.log(`Mux upload cancelled for asset ${assetId}`);
  }
}
