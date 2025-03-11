import { AppConfigService } from "@/core/config/config.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import Mux from "@mux/mux-node";
import {
  Injectable,
  InternalServerErrorException,
  Logger,
  OnModuleInit,
} from "@nestjs/common";
import { AssetStatus, Prisma } from "@prisma/client";
import {
  MuxTokens,
  MuxUploadOptions,
  MuxUploadResult,
  VideoPlaybackData,
} from "../types/mux.types";

/**
 * MuxService class.
 */
@Injectable()
export class MuxService implements OnModuleInit {
  private readonly muxClient: Mux;
  private readonly logger: Logger = new Logger(MuxService.name);
  private readonly signingKey: string;
  private readonly signingKeySecret: string;

  constructor(
    private readonly configService: AppConfigService,
    private readonly prisma: PrismaService,
  ) {
    this.muxClient = new Mux({
      tokenId: this.configService.get("MUX_TOKEN_ID"),
      tokenSecret: this.configService.get("MUX_TOKEN_SECRET"),
    });

    this.signingKey = this.configService.get("MUX_SIGNING_KEY");
    this.signingKeySecret = this.configService.get("MUX_SIGNING_KEY_SECRET");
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
   * Creates a direct upload URL via Mux.
   * Uses passthrough to reliably associate uploaded media with our database records.
   * @param options Upload options.
   * @returns Mux upload result.
   */
  public async createDirectUpload(
    options: MuxUploadOptions,
    tx?: Prisma.TransactionClient,
  ): Promise<MuxUploadResult> {
    const {
      fileName,
      assetId,
      corsOrigin = "*",
      playbackPolicy = "public",
    } = options;

    this.logger.debug(
      `Creating Mux direct upload for asset ${assetId} with filename ${fileName}`,
    );

    try {
      const directUpload = await this.muxClient.video.uploads.create({
        cors_origin: corsOrigin,
        new_asset_settings: {
          playback_policy: [playbackPolicy],
          passthrough: assetId,
          video_quality: "basic",
          max_resolution_tier: "1080p",
        },
      });

      // Update asset status to PROCESSING in the database.
      await (tx ?? this.prisma).asset.update({
        where: { id: assetId },
        data: {
          status: AssetStatus.PROCESSING,
          fileName,
          metadata: {
            muxUploadId: directUpload.id,
          },
        },
      });

      const expiresAt: Date = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);
      this.logger.debug(`Created Mux direct upload for asset ${assetId}`);
      return {
        uploadId: directUpload.id,
        uploadUrl: directUpload.url,
        expiresAt,
      };
    } catch (error) {
      this.logger.error(
        `Error creating Mux direct upload: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException("Mux upload creation failed");
    }
  }

  /**
   * Deletes a Mux asset.
   * @param muxAssetId Mux asset ID.
   */
  public async deleteAsset(muxAssetId: string): Promise<void> {
    try {
      await this.muxClient.video.assets.delete(muxAssetId);
      this.logger.debug(`Deleted Mux asset ${muxAssetId}`);
    } catch (error) {
      this.logger.error(
        `Error deleting Mux asset: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Generate both playback and thumbnail tokens
   * @param playbackId Mux playback ID
   * @param expiresIn JWT expiration time (default: 1h)
   */
  public async generateTokens(
    playbackId: string,
    expiresIn = "1h",
  ): Promise<MuxTokens> {
    try {
      const tokens = await this.muxClient.jwt.signPlaybackId(playbackId, {
        expiration: expiresIn,
        type: ["video", "thumbnail"],
        keySecret: this.signingKeySecret,
        keyId: this.signingKey,
      });

      return {
        playback: {
          token: tokens["playback-token"],
        },
        thumbnail: {
          token: tokens["thumbnail-token"],
        },
      };
    } catch (error) {
      this.logger.error(
        `Failed to generate tokens for playback ID ${playbackId}`,
        error,
      );
      throw error;
    }
  }

  /**
   * Generates a signed playback URL for private videos.
   * @param playbackId Mux playback ID.
   * @param expiresInSeconds Expiration time in seconds.
   * @returns Signed playback URL.
   */
  public async generateSignedPlaybackUrl(
    playbackId: string,
    expiresInSeconds = 3600,
  ): Promise<string> {
    if (!playbackId) throw new Error("Playback ID is required");

    try {
      // Generate token with proper expiration
      const tokens = await this.generateTokens(
        playbackId,
        `${expiresInSeconds}s`,
      );

      return `https://stream.mux.com/${playbackId}.m3u8?token=${tokens.playback.token}`;
    } catch (error) {
      this.logger.error(`Failed to generate signed URL: ${playbackId}`, error);
      throw error;
    }
  }

  /**
   * Retrieves video playback data for a Mux playback ID
   * @param playbackId Mux playback ID
   * @param options Optional options for playback generation
   * @returns Object containing all relevant playback URLs and metadata
   */
  public async getVideoPlaybackData(
    playbackId: string,
    options: Record<string, unknown> = {},
  ): Promise<VideoPlaybackData> {
    if (!playbackId) throw new Error("Playback ID is required");

    const isPrivate = options.private;
    const expiresInSeconds = options.expiresInSeconds || 3600;

    let streamingUrl: string;
    let tokens: MuxTokens | null = null;

    if (isPrivate) {
      tokens = await this.generateTokens(playbackId, `${expiresInSeconds}s`);
      streamingUrl = `https://stream.mux.com/${playbackId}.m3u8?token=${tokens.playback.token}`;
    } else {
      streamingUrl = `https://stream.mux.com/${playbackId}.m3u8`;
    }

    // HLS URL is the same as streaming URL
    const hlsUrl = streamingUrl;

    // Generate MP4 URL
    let mp4Url = `https://stream.mux.com/${playbackId}/high.mp4`;
    if (isPrivate && tokens) {
      mp4Url = `${mp4Url}?token=${tokens.playback.token}`;
    }

    // Generate thumbnail URL
    let thumbnailUrl = this.getThumbnailUrl(playbackId, options);
    if (isPrivate && tokens) {
      thumbnailUrl = `${thumbnailUrl}${thumbnailUrl.includes("?") ? "&" : "?"}token=${tokens.thumbnail.token}`;
    }

    return {
      playbackId,
      streamingUrl,
      hlsUrl,
      mp4Url,
      thumbnailUrl,
      tokens,
    };
  }

  /**
   * Generates a thumbnail URL for a Mux playback ID
   * @param playbackId Mux playback ID
   * @param options Thumbnail options like time and format
   * @returns Thumbnail URL string
   */
  public getThumbnailUrl(
    playbackId: string,
    options: Record<string, unknown> = {},
  ): string {
    if (!playbackId) throw new Error("Playback ID is required");

    const time = options.time !== undefined ? options.time : 0; // Time in seconds
    const width = options.width || 640;
    const format = options.format || "jpg";

    return `https://image.mux.com/${playbackId}/thumbnail.${format}?time=${time}&width=${width}`;
  }
}
