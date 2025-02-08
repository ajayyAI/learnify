import { randomUUID } from "node:crypto";
import {
  DeleteObjectCommand,
  ListObjectsV2Command,
  S3Client,
} from "@aws-sdk/client-s3";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { retry } from "@lifeomic/attempt";
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Asset, AssetStatus, AssetType } from "@prisma/client";
import { format } from "date-fns";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import { MuxService } from "../mux/mux.service";
import type {
  AssetUrlResponseDto,
  AwsConfig,
  SignedUrlOptions,
  SignedUrlResponse,
} from "./media.types";

const URL_EXPIRATION = {
  UPLOAD: 3600, // 1 hour for upload URLs
  DOWNLOAD: 3600, // 1 hour for download URLs
};

const MAX_UPLOAD_SIZE = {
  VIDEO: 1024 * 1024 * 1024, // 1GB
  IMAGE: 5 * 1024 * 1024, // 5MB
  DOCUMENT: 10 * 1024 * 1024, // 10MB
};

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);
  private readonly s3Client: S3Client;
  private readonly config: AwsConfig;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly muxService: MuxService,
  ) {
    this.config = {
      region: this.configService.getOrThrow("AWS_REGION"),
      publicAssetBucket: this.configService.getOrThrow(
        "AWS_PUBLIC_ASSET_BUCKET",
      ),
      privateAssetBucket: this.configService.getOrThrow(
        "AWS_PRIVATE_ASSET_BUCKET",
      ),
      accessKeyId: this.configService.getOrThrow("AWS_ACCESS_KEY_ID"),
      secretAccessKey: this.configService.getOrThrow("AWS_SECRET_ACCESS_KEY"),
      cloudFrontUrl: this.configService.getOrThrow(
        "CLOUDFRONT_DISTRIBUTION_URL",
      ),
      cloudFrontKeyPairId: this.configService.getOrThrow(
        "CLOUDFRONT_KEY_PAIR_ID",
      ),
      cloudFrontPrivateKey: this.configService.getOrThrow(
        "CLOUDFRONT_PRIVATE_KEY",
      ),
      maxUploadSize: {
        video: MAX_UPLOAD_SIZE.VIDEO,
        image: MAX_UPLOAD_SIZE.IMAGE,
        document: MAX_UPLOAD_SIZE.DOCUMENT,
      },
    };

    this.s3Client = new S3Client({
      region: this.config.region,
      credentials: {
        accessKeyId: this.config.accessKeyId,
        secretAccessKey: this.config.secretAccessKey,
      },
    });
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.checkS3Access();
      this.logger.log("Successfully connected to AWS S3");
    } catch (error) {
      this.logger.error("Failed to connect to AWS S3", error);
      throw error;
    }
  }

  private async checkS3Access(): Promise<void> {
    try {
      await this.s3Client.send(
        new ListObjectsV2Command({
          Bucket: this.config.publicAssetBucket,
          MaxKeys: 1,
        }),
      );
    } catch (error) {
      this.logger.error("Failed to check S3 access", error);
      throw error;
    }
  }

  private validateUpload(
    contentType: string,
    fileSize: number,
    type: AssetType,
  ) {
    // Validate file size based on asset type
    const maxSize =
      this.config.maxUploadSize[
        type.toLowerCase() as keyof typeof this.config.maxUploadSize
      ];

    if (!maxSize) {
      throw new BadRequestException(`Unsupported asset type: ${type}`);
    }

    if (fileSize > maxSize) {
      throw new BadRequestException(
        `File size exceeds maximum allowed size of ${maxSize / (1024 * 1024)}MB for ${type}`,
      );
    }

    // Validate content type based on asset type
    const validTypes = {
      [AssetType.VIDEO]: ["video/mp4", "video/webm", "video/quicktime"],
      [AssetType.IMAGE]: [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
        "image/gif",
      ],
      [AssetType.DOCUMENT]: [
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ],
    };

    const allowedTypes = validTypes[type];
    if (!allowedTypes?.includes(contentType.toLowerCase())) {
      throw new BadRequestException(
        `Invalid content type for ${type}. Must be one of: ${allowedTypes?.join(", ")}`,
      );
    }
  }

  async generateUploadUrl(
    options: SignedUrlOptions,
  ): Promise<SignedUrlResponse> {
    try {
      const {
        contentType,
        fileSize,
        fileType,
        fileName,
        metadata = {},
      } = options;

      // Convert fileType to uppercase for validation
      const type = fileType.toUpperCase() as AssetType;
      this.validateUpload(contentType, fileSize, type);

      // Generate unique key with proper path structure
      const key = `${type.toLowerCase()}/${format(new Date(), "yyyy/MM/dd")}/${randomUUID()}/${fileName}`;

      // Create asset record
      const asset = await this.prisma.$transaction(async (tx) => {
        const asset = await tx.asset.create({
          data: {
            bucket: this.config.publicAssetBucket,
            key,
            filename: fileName,
            mimeType: contentType,
            size: fileSize,
            type,
            status: AssetStatus.PENDING,
            metadata: metadata,
          },
        });

        if (type === AssetType.VIDEO) {
          // For videos, create a temporary video asset details record
          // We'll update this with actual Mux details after the upload is complete
          await tx.videoAsset.create({
            data: {
              assetId: asset.id,
              muxAssetId: `temp_${randomUUID()}`, // Temporary ID to track processing
              muxPlaybackId: "", // Will be updated after Mux processing
              duration: 0,
            },
          });
        }
        return asset;
      });

      // Generate presigned URL for upload
      const command = new PutObjectCommand({
        Bucket: this.config.publicAssetBucket,
        Key: key,
        ContentType: contentType,
        Metadata: {
          assetId: asset.id,
          ...metadata,
        },
        CacheControl: "max-age=31536000", // 1 year cache for assets
      });

      const url = await retry(
        async () =>
          getSignedUrl(this.s3Client, command, {
            expiresIn: URL_EXPIRATION.UPLOAD,
          }),
        {
          maxAttempts: 3,
          delay: 1000,
          factor: 2,
          handleError: (error, context) => {
            this.logger.warn(
              `Retry attempt ${context.attemptNum} for key: ${key} - ${error.message}`,
            );
          },
        },
      );

      return { url, assetId: asset.id };
    } catch (error) {
      this.logger.error("Failed to generate upload URL", error);
      throw error;
    }
  }

  async completeUpload(assetId: string, isPublic = false) {
    const asset = await this.prisma.asset.findUnique({
      where: { id: assetId },
      include: {
        videoDetails: true,
      },
    });

    if (!asset) {
      throw new NotFoundException(`Asset not found: ${assetId}`);
    }

    // For videos, we need to create a Mux asset after S3 upload is complete
    if (asset.type === AssetType.VIDEO) {
      try {
        // Get the S3 URL for the download video for Mux
        const s3Url = `${this.config.cloudFrontUrl}/${asset.key}`;

        // Create Mux asset from the S3 URL
        const muxAsset = await this.muxService.createAssetFromUrl({
          url: s3Url,
          isPublic,
        });

        // Update the video details with Mux information
        await this.prisma.videoAsset.update({
          where: { assetId },
          data: {
            muxAssetId: muxAsset.assetId,
            muxPlaybackId: muxAsset.playbackId,
            asset: {
              update: {
                status: muxAsset.status,
              },
            },
          },
        });

        return asset;
      } catch (error) {
        this.logger.error(`Failed to create Mux asset for ${assetId}`, error);

        // Update asset status to failed
        await this.prisma.asset.update({
          where: { id: assetId },
          data: { status: AssetStatus.FAILED },
        });

        throw error;
      }
    }

    // For images and documents, just mark as ready
    await this.prisma.asset.update({
      where: { id: assetId },
      data: { status: AssetStatus.READY },
    });

    return asset;
  }

  async getAssetUrl(
    assetId: string,
    expiresIn = URL_EXPIRATION.DOWNLOAD,
  ): Promise<AssetUrlResponseDto> {
    const asset = await this.prisma.asset.findUnique({
      where: { id: assetId },
      include: {
        videoDetails: true,
      },
    });

    if (!asset) {
      throw new NotFoundException(`Asset not found: ${assetId}`);
    }

    // For videos, return the Mux streaming URL
    if (asset.type === AssetType.VIDEO && asset.videoDetails) {
      const tokens = await this.muxService.refreshPlaybackToken(
        asset.videoDetails.muxPlaybackId,
        `${expiresIn}s`,
      );
      return {
        url: asset.videoDetails.muxPlaybackId,
        status: asset.status,
        type: AssetType.VIDEO,
        tokens,
      };
    }

    // For images and documents, return the CloudFront URL
    const url = `${this.config.cloudFrontUrl}/${asset.key}`;
    return {
      url,
      status: asset.status,
      type: asset.type,
      ...(asset.type === AssetType.VIDEO ? { tokens: undefined } : {}),
    };
  }

  async deleteAsset(assetId: string): Promise<void> {
    const asset = await this.prisma.asset.findUnique({
      where: { id: assetId },
      include: {
        videoDetails: true,
      },
    });

    if (!asset) {
      throw new NotFoundException(`Asset not found: ${assetId}`);
    }

    await this.prisma.$transaction(async (tx) => {
      // Delete Mux asset if it's a video
      if (asset.type === AssetType.VIDEO && asset.videoDetails?.muxAssetId) {
        await this.muxService.deleteAsset(asset.videoDetails.muxAssetId);
      }

      // Delete from S3
      await this.s3Client.send(
        new DeleteObjectCommand({
          Bucket: asset.bucket,
          Key: asset.key,
        }),
      );

      // Delete from database
      await tx.asset.delete({
        where: { id: assetId },
      });
    });
  }

  async findAssetWithId(assetId: string): Promise<Asset> {
    const asset = await this.prisma.asset.findUnique({
      where: { id: assetId },
      include: {
        videoDetails: true,
      },
    });

    if (!asset) {
      throw new NotFoundException(`Asset not found: ${assetId}`);
    }

    return asset;
  }
}
