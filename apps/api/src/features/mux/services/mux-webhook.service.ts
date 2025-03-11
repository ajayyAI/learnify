import { createHmac } from "node:crypto";
import { AppConfigService } from "@/core/config/config.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable, Logger, UnauthorizedException } from "@nestjs/common";
import { AssetStatus } from "@prisma/client";
import { MuxWebhookDto } from "../dto/mux.dto";
import { MUX_EVENTS } from "../types";

@Injectable()
export class MuxWebhookService {
  private readonly logger: Logger = new Logger(MuxWebhookService.name);
  private readonly webhookSecret: string;
  private readonly MAX_SIGNATURE_AGE = 5 * 60 * 1000; // 5 minutes

  constructor(
    private readonly configService: AppConfigService,
    private readonly prisma: PrismaService,
  ) {
    this.webhookSecret = this.configService.get("MUX_WEBHOOK_SECRET");
    if (!this.webhookSecret) {
      this.logger.warn("MUX_WEBHOOK_SECRET environment variable is not set");
    }
  }

  public verifyWebhookSignature(
    body: unknown,
    signatureHeader: string,
  ): boolean {
    // Implementation remains unchanged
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

  private async handleAssetReady(
    assetId: string,
    data: MuxWebhookDto["data"],
  ): Promise<void> {
    if (!data.playback_ids || data.playback_ids.length === 0) {
      this.logger.warn(`No playback IDs for asset ${assetId}`);
      return;
    }
    const playbackId: string = data.playback_ids[0].id;
    const duration: number = Math.round(data.duration || 0);
    let dimensions: { width: number; height: number } | null = null;
    if (data.aspect_ratio) {
      const [width, height] = data.aspect_ratio
        .split(":")
        .map((n: string) => Number.parseInt(n, 10));
      if (!(Number.isNaN(width) || Number.isNaN(height))) {
        dimensions = { width, height };
      }
    }
    await this.prisma.asset.update({
      where: { id: assetId },
      data: {
        status: AssetStatus.READY,
        muxAssetId: data.id,
        muxPlaybackId: playbackId,
        duration,
        dimensions: dimensions || undefined,
        metadata: {
          ...(data.metadata || {}),
          muxAssetId: data.id,
          muxPlaybackId: playbackId,
          aspectRatio: data.aspect_ratio,
          muxReadyAt: new Date().toISOString(),
        },
      },
    });
    this.logger.debug(
      `Asset ${assetId} is ready with playback ID ${playbackId}`,
    );
  }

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
