import { randomUUID } from "crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl as getCloudFrontSignedUrl } from "@aws-sdk/cloudfront-signer";
import { getSignedUrl as getS3SignedUrl } from "@aws-sdk/s3-request-presigner";
import { retry } from "@lifeomic/attempt";
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  OnModuleInit,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Asset, AssetStatus, AssetType } from "@prisma/client";
import { PrismaService } from "src/infrastructure/prisma/prisma.service";
import {
  AwsConfig,
  IMediaService,
  SignedUrlOptions,
  SignedUrlResponse,
} from "./media.types";
import { format } from "date-fns";

const MAX_FILE_SIZE = {
  VIDEO: 500 * 1024 * 1024, // 500MB
  IMAGE: 5 * 1024 * 1024, // 5MB
} as const;

const VALID_CONTENT_TYPES: Record<"VIDEO" | "IMAGE", readonly string[]> = {
  VIDEO: ["video/mp4", "video/webm"] as const,
  IMAGE: ["image/jpeg", "image/png", "image/webp"] as const,
} as const;

const URL_EXPIRATION = {
  UPLOAD: 3600, // 1 hour for upload URLs
  DOWNLOAD: 7200, // 2 hours for download URLs
  PUBLIC_CONTENT: 31536000, // 1 year for public content
};

@Injectable()
export class MediaService implements IMediaService, OnModuleInit {
  private readonly logger = new Logger(MediaService.name);
  private readonly s3Client: S3Client;
  private readonly config: AwsConfig;
  private isHealthy = false;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    const config = this.validateConfig();
    this.config = config;
    this.s3Client = this.createS3Client(config);
  }

  private validateConfig(): AwsConfig {
    try {
      const privateKey = this.configService
        .getOrThrow<string>("CLOUDFRONT_PRIVATE_KEY")
        .replace(/\\n/g, "\n")
        .replace(/"/g, "");

      return {
        region: this.configService.getOrThrow<string>("AWS_REGION"),
        bucketName: this.configService.getOrThrow<string>("AWS_BUCKET_NAME"),
        accessKeyId: this.configService.getOrThrow<string>("AWS_ACCESS_KEY_ID"),
        secretAccessKey: this.configService.getOrThrow<string>(
          "AWS_SECRET_ACCESS_KEY",
        ),
        cloudFrontUrl: this.configService.getOrThrow<string>(
          "CLOUDFRONT_DISTRIBUTION_URL",
        ),
        cloudFrontKeyPairId: this.configService.getOrThrow<string>(
          "CLOUDFRONT_KEY_PAIR_ID",
        ),
        cloudFrontPrivateKey: privateKey,
        maxUploadSize: {
          video: MAX_FILE_SIZE.VIDEO,
          image: MAX_FILE_SIZE.IMAGE,
        },
      };
    } catch (error) {
      this.logger.error("Invalid AWS configuration", error);
      throw new Error("Invalid AWS configuration");
    }
  }

  private createS3Client(config: AwsConfig): S3Client {
    return new S3Client({
      region: config.region,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
      maxAttempts: 3,
    });
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.checkS3Access();
      this.isHealthy = true;
      this.logger.log("Successfully connected to AWS S3");
    } catch (error) {
      this.isHealthy = false;
      this.logger.error("Failed to connect to AWS S3", error);
    }
  }

  private async checkS3Access(): Promise<void> {
    try {
      await this.s3Client.send(
        new ListObjectsV2Command({
          Bucket: this.config.bucketName,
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
  ): void {
    if (!VALID_CONTENT_TYPES[type].includes(contentType)) {
      throw new BadRequestException(
        `Invalid content type. Allowed types: ${VALID_CONTENT_TYPES[type].join(", ")}`,
      );
    }

    if (fileSize > MAX_FILE_SIZE[type]) {
      throw new BadRequestException(
        `File size exceeds maximum limit of ${MAX_FILE_SIZE[type] / (1024 * 1024)}MB`,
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
            bucket: this.config.bucketName,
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
          await tx.videoAssetDetails.create({
            data: {
              assetId: asset.id,
              muxAssetId: randomUUID(),
              duration: 0,
            },
          });
        } else if (type === AssetType.IMAGE) {
          await tx.imageAssetDetails.create({
            data: {
              assetId: asset.id,
            },
          });
        }
        return asset;
      });

      // Generate presigned URL for upload
      const command = new PutObjectCommand({
        Bucket: this.config.bucketName,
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
          getS3SignedUrl(this.s3Client, command, {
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
      throw new InternalServerErrorException("Failed to generate upload URL");
    }
  }

  async getAssetUrl(assetId: string, expiresIn?: number): Promise<string> {
    try {
      const asset = await this.prisma.asset.findUnique({
        where: { id: assetId },
        include: {
          videoDetails: true,
        },
      });

      if (!asset) {
        throw new NotFoundException("Asset not found");
      }

      let cloudFrontPath: string;
      
      if (asset.type === AssetType.VIDEO && asset.videoDetails?.muxPlaybackId) {
        cloudFrontPath = `/video/${asset.videoDetails.muxPlaybackId}`;
      } else {
        // For images and other assets, use the S3 key directly
        cloudFrontPath = asset.key;
      }

      const url = new URL(cloudFrontPath, this.config.cloudFrontUrl);
      const dateLessThan = new Date();
      dateLessThan.setSeconds(
        dateLessThan.getSeconds() + (expiresIn || URL_EXPIRATION.DOWNLOAD),
      );

      return await retry(
        async () =>
          getCloudFrontSignedUrl({
            url: url.toString(),
            keyPairId: this.config.cloudFrontKeyPairId,
            privateKey: this.config.cloudFrontPrivateKey,
            dateLessThan: dateLessThan.toISOString(),
          }),
        {
          maxAttempts: 2,
          delay: 1000,
          factor: 2,
          handleError: (error, context) => {
            this.logger.warn(
              `Retry attempt ${context.attemptNum} for asset: ${assetId} - ${error.message}`,
              { error },
            );
          },
        },
      );
    } catch (error) {
      this.logger.error(
        `Failed to generate URL for asset: ${assetId}`,
        { error },
      );
      throw new InternalServerErrorException("Failed to generate asset URL");
    }
  }

  async verifyUpload(assetId: string): Promise<Asset> {
    try {
      const asset = await this.prisma.asset.findUnique({
        where: { id: assetId },
      });

      if (!asset) {
        throw new NotFoundException("Asset not found");
      }

      // Verify the asset exists in S3
      try {
        await this.s3Client.send(
          new GetObjectCommand({
            Bucket: asset.bucket,
            Key: asset.key,
          })
        );
      } catch (error) {
        throw new BadRequestException("Asset file not found in storage");
      }

      // Update asset status to READY if it's an image
      // For videos, the status will be updated by Mux webhook
      if (asset.type === AssetType.IMAGE) {
        await this.prisma.asset.update({
          where: { id: assetId },
          data: { status: AssetStatus.READY },
        });
      }

      return asset;
    } catch (error) {
      this.logger.error(`Failed to verify upload for asset: ${assetId}`, error);
      throw error;
    }
  }

  async deleteAsset(assetId: string): Promise<void> {
    try {
      const asset = await this.prisma.asset.findUnique({
        where: { id: assetId },
        include: {
          videoDetails: true,
        },
      });

      if (!asset) {
        throw new NotFoundException("Asset not found");
      }

      // Delete from storage
      await this.s3Client.send(
        new DeleteObjectCommand({
          Bucket: asset.bucket,
          Key: asset.key,
        }),
      );

      // Delete from Mux if it's a video asset
      if (asset.type === AssetType.VIDEO && asset.videoDetails?.muxAssetId) {
        // TODO: Implement Mux asset deletion
      }

      // Delete from database (will cascade to details)
      await this.prisma.asset.delete({
        where: { id: assetId },
      });
    } catch (error) {
      this.logger.error(`Failed to delete asset: ${assetId}`, error);
      throw error;
    }
  }
}
