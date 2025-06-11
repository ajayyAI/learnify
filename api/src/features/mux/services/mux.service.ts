import { AppConfigService } from '@/core/config/config.service';
import { getErrorMessage, getErrorStack } from '@/core/utils';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import Mux from '@mux/mux-node';
import { HeadersLike } from '@mux/mux-node/core.mjs';
import {
  Injectable,
  InternalServerErrorException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { AssetStatus, Prisma } from '@prisma/client';
import {
  MuxTokens,
  MuxUploadOptions,
  MuxUploadResult,
  VideoPlaybackData,
} from '../types/mux.types';

/**
 * Service for interfacing with Mux.
 * Provides methods to create direct uploads, generate signed playback URLs,
 * and retrieve video playback data.
 */
@Injectable()
export class MuxService implements OnModuleInit {
  private readonly muxClient: Mux;
  private readonly logger: Logger = new Logger(MuxService.name);
  private readonly signingKey: string;
  private readonly signingKeySecret: string;
  private readonly webhookSecret?: string;

  constructor(
    private readonly configService: AppConfigService,
    private readonly prisma: PrismaService,
  ) {
    // Required configurations - will throw if not set
    const tokenId = this.configService.getRequired('MUX_TOKEN_ID');
    const tokenSecret = this.configService.getRequired('MUX_TOKEN_SECRET');

    this.muxClient = new Mux({
      tokenId,
      tokenSecret,
    });

    this.signingKey = this.configService.get('MUX_SIGNING_KEY') as string;
    this.signingKeySecret = this.configService.get(
      'MUX_SIGNING_KEY_SECRET',
    ) as string;

    this.webhookSecret = this.configService.get('MUX_WEBHOOK_SECRET') as
      | string
      | undefined;
    if (!this.webhookSecret) {
      this.logger.warn('MUX_WEBHOOK_SECRET environment variable is not set');
    }
  }

  /**
   * Lifecycle hook that confirms connectivity to Mux.
   * @returns Promise<void>
   */
  public async onModuleInit(): Promise<void> {
    try {
      await this.muxClient.video.assets.list({ limit: 1 });
      this.logger.log('Successfully connected to Mux');
    } catch (error) {
      this.logger.error('Failed to connect to Mux', error);
      throw error;
    }
  }

  /**
   * Creates a direct upload URL via Mux.
   * The passthrough field is used to associate the uploaded media with a database record.
   *
   * @param options - Upload options including assetId, fileName, corsOrigin, and playbackPolicy.
   * @param tx - Optional Prisma transaction client.
   * @returns A promise that resolves to a MuxUploadResult.
   * @throws InternalServerErrorException if creation fails.
   */
  public async createDirectUpload(
    options: MuxUploadOptions,
    tx?: Prisma.TransactionClient,
  ): Promise<MuxUploadResult> {
    const {
      fileName,
      assetId,
      corsOrigin = '*',
      playbackPolicy = 'public',
    } = options;
    this.logger.debug(
      `Creating Mux direct upload for asset ${assetId} with filename ${fileName}`,
    );

    const client = tx ?? this.prisma;

    try {
      const directUpload = await this.muxClient.video.uploads.create({
        cors_origin: corsOrigin,
        new_asset_settings: {
          playback_policy: [playbackPolicy],
          passthrough: assetId,
          video_quality: 'basic',
          max_resolution_tier: '1080p',
          input: [
            {
              generated_subtitles: [
                {
                  language_code: 'en',
                  name: 'English CC',
                },
              ],
            },
          ],
        },
      });

      const assetRecord = await client.asset.findUnique({
        where: { id: assetId },
        select: { metadata: true },
      });
      const existingMetadata =
        assetRecord &&
        typeof assetRecord.metadata === 'object' &&
        assetRecord.metadata !== null
          ? assetRecord.metadata
          : {};

      // Update asset status to PROCESSING and attach muxUploadId metadata.
      await client.asset.update({
        where: { id: assetId },
        data: {
          status: AssetStatus.PROCESSING,
          fileName,
          metadata: {
            ...existingMetadata,
            muxUploadId: directUpload.id,
          },
        },
      });

      // Calculate expiration date (e.g., 7 days from now).
      const expiresAt: Date = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      this.logger.debug(`Created Mux direct upload for asset ${assetId}`);
      return {
        uploadId: directUpload.id,
        uploadUrl: directUpload.url,
        expiresAt,
      };
    } catch (error) {
      this.logger.error(
        `Error creating Mux direct upload: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      throw new InternalServerErrorException('Mux upload creation failed');
    }
  }

  /**
   * Deletes a Mux asset.
   *
   * @param muxAssetId - The Mux asset ID to delete.
   * @returns A promise that resolves when deletion is complete.
   * @throws Error if deletion fails.
   */
  public async deleteAsset(muxAssetId: string): Promise<void> {
    try {
      await this.muxClient.video.assets.delete(muxAssetId);
      this.logger.debug(`Deleted Mux asset ${muxAssetId}`);
    } catch (error) {
      this.logger.error(
        `Error deleting Mux asset: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      throw error;
    }
  }

  /**
   * Generates playback and thumbnail tokens for a given playback ID.
   *
   * @param playbackId - The Mux playback ID.
   * @param expiresIn - Token expiration duration (default: "1h").
   * @returns A promise that resolves to MuxTokens.
   * @throws Error if token generation fails.
   */
  public async generateTokens(
    playbackId: string,
    expiresIn = '1h',
  ): Promise<MuxTokens> {
    try {
      const tokens = await this.muxClient.jwt.signPlaybackId(playbackId, {
        expiration: expiresIn,
        type: ['video', 'thumbnail'],
        keySecret: this.signingKeySecret,
        keyId: this.signingKey,
      });

      const playbackToken = tokens['playback-token'] as string;
      const thumbnailToken = tokens['thumbnail-token'] as string;

      if (!playbackToken || !thumbnailToken) {
        throw new Error('Failed to generate required tokens');
      }

      return {
        playback: {
          token: playbackToken,
        },
        thumbnail: {
          token: thumbnailToken,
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
   *
   * @param playbackId - The Mux playback ID.
   * @param expiresInSeconds - Expiration time in seconds (default: 3600).
   * @returns A promise that resolves to a signed playback URL.
   * @throws Error if playbackId is missing or token generation fails.
   */
  public async generateSignedPlaybackUrl(
    playbackId: string,
    expiresInSeconds = 3600,
  ): Promise<string> {
    if (!playbackId) {
      throw new Error('Playback ID is required');
    }
    try {
      const tokens = await this.generateTokens(
        playbackId,
        `${expiresInSeconds}s`,
      );
      return `https://stream.mux.com/${playbackId}.m3u8?token=${tokens.playback.token}`;
    } catch (error) {
      this.logger.error(
        `Failed to generate signed URL for playback ID: ${playbackId}`,
        error,
      );
      throw error;
    }
  }

  /**
   * Retrieves video playback data for a given Mux playback ID.
   *
   * @param playbackId - The Mux playback ID.
   * @param options - Optional playback options. Options may include:
   *                  - private (boolean): Whether the video is private.
   *                  - expiresInSeconds (number): Token expiration time in seconds (default: 3600).
   * @returns A promise that resolves to VideoPlaybackData.
   * @throws Error if playbackId is missing or token generation fails.
   */
  public async getVideoPlaybackData(
    playbackId: string,
    options: {
      private?: boolean;
      expiresInSeconds?: number;
      time?: number;
      width?: number;
      format?: string;
    } = {},
  ): Promise<VideoPlaybackData> {
    if (!playbackId) {
      throw new Error('Playback ID is required');
    }
    const isPrivate: boolean = Boolean(options.private);
    const expiresInSeconds: number = options.expiresInSeconds || 3600;

    let streamingUrl: string;
    let tokens: MuxTokens;

    if (isPrivate) {
      tokens = await this.generateTokens(playbackId, `${expiresInSeconds}s`);
      streamingUrl = `https://stream.mux.com/${playbackId}.m3u8?token=${tokens.playback.token}`;
    } else {
      // For public videos, use empty tokens
      tokens = {
        playback: { token: '' },
        thumbnail: { token: '' },
      };
      streamingUrl = `https://stream.mux.com/${playbackId}.m3u8`;
    }

    // HLS URL is identical to the streaming URL.
    const hlsUrl: string = streamingUrl;

    // Generate MP4 URL.
    let mp4Url = `https://stream.mux.com/${playbackId}/high.mp4`;
    if (isPrivate) {
      mp4Url = `${mp4Url}?token=${tokens.playback.token}`;
    }
    // Generate thumbnail URL.
    let thumbnailUrl: string = this.getThumbnailUrl(playbackId, options);
    if (isPrivate) {
      thumbnailUrl = `${thumbnailUrl}${thumbnailUrl.includes('?') ? '&' : '?'}token=${tokens.thumbnail.token}`;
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
   * Generates a thumbnail URL for a given Mux playback ID.
   *
   * @param playbackId - The Mux playback ID.
   * @param options - Optional thumbnail options. Options may include:
   *                  - time (number): Time in seconds for the thumbnail (default: 0).
   *                  - width (number): Thumbnail width (default: 640).
   *                  - format (string): Image format (default: "jpg").
   * @returns The generated thumbnail URL.
   * @throws Error if playbackId is missing.
   */
  public getThumbnailUrl(
    playbackId: string,
    options: { time?: number; width?: number; format?: string } = {},
  ): string {
    if (!playbackId) {
      throw new Error('Playback ID is required');
    }
    const time: number = options.time !== undefined ? options.time : 0;
    const width: number = options.width || 640;
    const format: string = options.format || 'jpg';
    return `https://image.mux.com/${playbackId}/thumbnail.${format}?time=${time}&width=${width}`;
  }

  /**
   * Verifies the webhook signature from Mux and unwraps the event payload.
   * Uses the Mux SDK's unwrap method which handles both verification and parsing.
   *
   * @param body - The raw webhook payload as a string.
   * @param headers - The headers from the request.
   * @returns The verified and parsed webhook event if signature is valid.
   * @throws Error if signature verification fails or payload is invalid.
   */
  public unwrapWebhookEvent(body: string, headers: HeadersLike) {
    try {
      if (!this.webhookSecret) {
        this.logger.error('Webhook secret is not configured');
        throw new Error('Webhook secret is not configured');
      }

      if (!headers) {
        this.logger.error('Missing request headers');
        throw new Error('Missing request headers');
      }
      // The unwrap method both verifies the signature and parses the event
      return this.muxClient.webhooks.unwrap(body, headers, this.webhookSecret);
    } catch (error) {
      this.logger.error(
        `Error processing webhook: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      throw error;
    }
  }

  /**
   * Verifies only the webhook signature from Mux without unwrapping the payload.
   * This is useful when you need to verify the signature but handle parsing separately.
   *
   * @param body - The webhook payload as a string.
   * @param signatureHeader - The signature header from the request.
   * @returns True if the signature is valid, false otherwise.
   */
  public verifyWebhookSignature(
    body: string,
    signatureHeader: HeadersLike,
  ): boolean {
    try {
      if (!(this.webhookSecret && signatureHeader)) {
        this.logger.warn('Missing webhook secret or signature');
        return false;
      }

      // Extract the signature value - the SDK expects the raw signature value, not an object
      const signatureValue =
        typeof signatureHeader === 'string'
          ? signatureHeader
          : signatureHeader['mux-signature'] || '';

      if (!signatureValue) {
        this.logger.warn('Could not extract signature value from header');
        return false;
      }

      // The verifySignature method doesn't return a boolean, it throws an error if validation fails
      // So if it doesn't throw, we consider it valid
      this.muxClient.webhooks.verifySignature(
        body,
        signatureValue,
        this.webhookSecret,
      );
      return true;
    } catch (error) {
      this.logger.error(
        `Error verifying webhook signature: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      return false;
    }
  }
}
