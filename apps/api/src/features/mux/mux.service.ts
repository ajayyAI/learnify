import { createHmac } from "node:crypto";
import Mux from "@mux/mux-node";
import {
  Injectable,
  Logger,
  OnModuleInit,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService as NestJwtService } from "@nestjs/jwt";
import { AssetStatus, AssetType } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import {
  AssetDetails,
  CreateAssetOptions,
  CreateAssetResponse,
  MuxTokens,
} from "./mux.types";

const MUX_STATUS_MAP: Record<string, AssetStatus> = {
  preparing: AssetStatus.PROCESSING,
  ready: AssetStatus.READY,
  errored: AssetStatus.FAILED,
};

@Injectable()
export class MuxService implements OnModuleInit {
  private readonly logger = new Logger(MuxService.name);
  private readonly muxClient: Mux;
  private readonly webhookSecret: string;
  private readonly signingKey: string;
  private readonly signingKeySecret: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly jwtService: NestJwtService,
  ) {
    const tokenId = this.configService.getOrThrow<string>("MUX_TOKEN_ID");
    const tokenSecret =
      this.configService.getOrThrow<string>("MUX_TOKEN_SECRET");
    this.webhookSecret =
      this.configService.getOrThrow<string>("MUX_WEBHOOK_SECRET");
    this.signingKey = this.configService.getOrThrow<string>("MUX_SIGNING_KEY");
    this.signingKeySecret = this.configService.getOrThrow<string>(
      "MUX_SIGNING_KEY_SECRET",
    );

    this.muxClient = new Mux({
      tokenId: tokenId,
      tokenSecret: tokenSecret,
    });
  }

  async onModuleInit() {
    try {
      await this.muxClient.video.assets.list({ limit: 1 });
      this.logger.log("Successfully connected to Mux");
    } catch (error) {
      this.logger.error("Failed to connect to Mux", error);
      throw error;
    }
  }

  /**
   * Generate both playback and thumbnail tokens
   * @param playbackId Mux playback ID
   * @param expiresIn JWT expiration time (default: 1h)
   */
  async generateTokens(
    playbackId: string,
    expiresIn = "1h",
  ): Promise<MuxTokens> {
    try {
      // Generate both tokens in parallel
      const [playback, thumbnail] = await Promise.all([
        this.jwtService.signAsync(
          {
            sub: playbackId,
            aud: "v",
            kid: this.signingKey,
          },
          {
            secret: this.signingKeySecret,
            algorithm: "RS256",
            expiresIn,
          },
        ),
        this.jwtService.signAsync(
          {
            sub: playbackId,
            aud: "t",
            kid: this.signingKey,
          },
          {
            secret: this.signingKeySecret,
            algorithm: "RS256",
            expiresIn,
          },
        ),
      ]);

      const decoded = this.jwtService.decode(playback) as { exp: number };

      return {
        playback: {
          token: playback,
          exp: decoded.exp,
        },
        thumbnail: {
          token: thumbnail,
          exp: decoded.exp,
        },
      };
    } catch (error) {
      this.logger.error(`Failed to generate tokens: ${playbackId}`, error);
      throw error;
    }
  }

  async refreshPlaybackToken(
    playbackId: string,
    expiresIn?: string,
  ): Promise<MuxTokens> {
    return await this.generateTokens(playbackId, expiresIn);
  }

  async createAssetFromUrl({
    url,
    isPublic = false,
    quality = "basic",
  }: CreateAssetOptions): Promise<CreateAssetResponse> {
    try {
      const asset = await this.muxClient.video.assets.create({
        input: [{ url }],
        playback_policy: [isPublic ? "public" : "signed"],
        video_quality: quality,
      });

      const playbackId = asset.playback_ids?.[0]?.id;
      if (!playbackId) {
        throw new Error("No playback ID found for created asset");
      }

      let streamingUrl = this.generateStreamingUrl(playbackId);
      let thumbnailUrl = `https://image.mux.com/${playbackId}/thumbnail.jpg`;
      let tokens: MuxTokens | null = null;

      if (!isPublic) {
        tokens = await this.generateTokens(playbackId);
        streamingUrl = `${streamingUrl}?token=${tokens.playback.token}`;
        thumbnailUrl = `${thumbnailUrl}?token=${tokens.thumbnail.token}`;
      }

      return {
        assetId: asset.id,
        status: MUX_STATUS_MAP[asset.status] || AssetStatus.PENDING,
        playbackId,
        streamingUrl,
        thumbnailUrl,
        tokens,
      };
    } catch (error) {
      this.logger.error("Error creating Mux asset", error);
      throw error;
    }
  }

  async getAssetDetails(assetId: string): Promise<AssetDetails> {
    const videoDetails = await this.prisma.videoAssetDetails.findUnique({
      where: { muxAssetId: assetId },
      include: {
        asset: true,
      },
    });

    if (!videoDetails) {
      throw new Error(`Video asset not found: ${assetId}`);
    }

    const tokens = await this.generateTokens(videoDetails.muxPlaybackId);
    const streamingUrl = `${this.generateStreamingUrl(videoDetails.muxPlaybackId)}?token=${tokens.playback.token}`;
    const thumbnailUrl = `https://image.mux.com/${videoDetails.muxPlaybackId}/thumbnail.jpg?token=${tokens.thumbnail.token}`;

 return {
  id: videoDetails.asset.id,
  status: videoDetails.asset.status,
  muxAssetId: videoDetails.muxAssetId,
  muxPlaybackId: videoDetails.muxPlaybackId,
  duration: videoDetails.duration,
  streamingUrl,
  thumbnailUrl,
  tokens,
};
  }

  generateStreamingUrl(playbackId: string): string {
    return `https://stream.mux.com/${playbackId}.m3u8?max_resolution=1080p`;
  }

  generateThumbnailUrl(playbackId: string, time?: number): string {
    const baseUrl = `https://image.mux.com/${playbackId}/thumbnail`;
    if (time !== undefined) {
      return `${baseUrl}.jpg?time=${time}`;
    }
    return `${baseUrl}.jpg`;
  }

  // biome-ignore lint/suspicious/noExplicitAny: ignore
  async handleWebhook(payload: any, signature: string) {
    // Verify webhook signature
    if (!this.verifyWebhookSignature(payload, signature)) {
      this.logger.warn("Invalid webhook signature");
      throw new UnauthorizedException("Invalid webhook signature");
    }

    switch (payload.type) {
      case "video.asset.ready":
        await this.handleAssetReady(payload.data.id, payload);
        break;
      case "video.asset.errored":
        await this.handleAssetError(payload.data.id);
        break;
      default:
        this.logger.debug(`Unhandled Mux webhook event: ${payload.type}`);
    }
  }

  private verifyWebhookSignature(
    // biome-ignore lint/suspicious/noExplicitAny: ignore
    payload: any,
    signatureHeader: string,
  ): boolean {
    try {
      if (!signatureHeader) {
        return false;
      }

      // Parse signature header
      const [timestampStr, signatureStr] = signatureHeader.split(",");
      const timestamp = timestampStr.replace("t=", "");
      const signature = signatureStr.replace("v1=", "");

      // Check timestamp is within 5 minutes
      const timestampMs = Number.parseInt(timestamp, 10) * 1000;
      const now = Date.now();
      const fiveMinutes = 5 * 60 * 1000;

      if (Math.abs(now - timestampMs) > fiveMinutes) {
        this.logger.warn("Webhook timestamp is too old");
        return false;
      }

      // Create signed payload
      const signedPayload = `${timestamp}.${JSON.stringify(payload)}`;

      // Generate expected signature
      const expectedSignature = createHmac("sha256", this.webhookSecret)
        .update(signedPayload)
        .digest("hex");

      return signature === expectedSignature;
    } catch (error) {
      this.logger.error("Error verifying webhook signature", error);
      return false;
    }
  }

  // biome-ignore lint/suspicious/noExplicitAny: ignore
  private async handleAssetReady(assetId: string, payload: any) {
    const { status, playback_ids, duration } = payload.data;

    const playbackId = playback_ids?.[0]?.id;

   const videoDetails = await this.prisma.videoAssetDetails.findFirst({
  where: {
    muxAssetId: {
      startsWith: "temp_",
    },
    asset: {
      status: AssetStatus.PROCESSING,
      type: AssetType.VIDEO,
    },
  },
  include: {
    asset: true,
  },
  orderBy: {
    asset: {
      createdAt: "desc",
    },
  },
});

// Use transaction to update both asset and videoDetails
await this.prisma.$transaction(async (tx) => {
  await tx.asset.update({
    where: { id: videoDetails.asset.id },
    data: {
      status: MUX_STATUS_MAP[status] || AssetStatus.FAILED,
    },
  });

  await tx.videoAssetDetails.update({
    where: { id: videoDetails.id },
    data: {
      muxAssetId: assetId,
      muxPlaybackId: playbackId,
      duration: Math.round(duration),
    },
  });
});
  }

private async handleAssetError(assetId: string) {
  const videoDetails = await this.prisma.videoAssetDetails.findFirst({
    where: {
      muxAssetId: {
        startsWith: "temp_",
      },
      asset: {
        status: AssetStatus.PROCESSING,
        type: AssetType.VIDEO,
      },
    },
    include: {
      asset: true,
    },
    orderBy: {
      asset: {
        createdAt: "desc",
      },
    },
  });

  if (!videoDetails || !videoDetails.asset) {
    this.logger.error(
      `No matching video asset found for Mux asset: ${assetId}`,
    );
    return;
  }

  await this.prisma.$transaction(async (tx) => {
    await tx.asset.update({
      where: { id: videoDetails.asset.id },
      data: {
        status: AssetStatus.FAILED,
      },
    });

    await tx.videoAssetDetails.update({
      where: { id: videoDetails.id },
      data: {
        muxAssetId: assetId,
      },
    });
  });
}
}
