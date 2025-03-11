import { AppConfigService } from "@/core/config/config.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  GetObjectCommandInput,
  PutObjectCommand,
  PutObjectCommandInput,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import {
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { AssetStatus, AssetType } from "@prisma/client";
import {
  ASSET_CONFIG,
  ERROR_MESSAGES,
} from "../assets/constants/asset.constants";
import { S3_CALLBACK_ERROR_MESSAGES } from "./constants/s3.constant";
import { S3UploadCallbackDto } from "./dto/upload-callback.dto";
import {
  S3DownloadUrlOptions,
  S3DownloadUrlResult,
  S3UploadUrlOptions,
  S3UploadUrlResult,
} from "./types/s3.types";

/**
 * Types of S3 buckets used for assets
 */
export enum BucketType {
  PUBLIC = "public",
  PRIVATE = "private",
}

export interface S3CallbackResult {
  assetId: string;
  status: AssetStatus;
}

/**
 * S3 Service - Handles all AWS S3 operations for asset storage
 * Responsible for generating presigned URLs for uploads and downloads
 */
@Injectable()
export class S3Service {
  private readonly s3Client: S3Client;
  private readonly publicBucket: string;
  private readonly privateBucket: string;
  private readonly logger: Logger = new Logger(S3Service.name);

  constructor(
    private readonly configService: AppConfigService,
    private readonly prisma: PrismaService,
  ) {
    this.s3Client = new S3Client({
      region: this.configService.get("AWS_REGION"),
      credentials: {
        accessKeyId: this.configService.get("AWS_ACCESS_KEY_ID"),
        secretAccessKey: this.configService.get("AWS_SECRET_ACCESS_KEY"),
      },
    });
    this.publicBucket = this.configService.get("AWS_PUBLIC_ASSET_BUCKET");
    this.privateBucket = this.configService.get("AWS_PRIVATE_ASSET_BUCKET");
  }

  /**
   * Returns bucket name based on asset type
   *
   * @param assetType - Type of asset to store
   * @returns Appropriate bucket name for the asset type
   */
  public getBucketNameForAssetType(assetType: AssetType): string {
    // Public assets: images and non-sensitive content
    if (assetType === AssetType.IMAGE) {
      return this.publicBucket;
    }

    // Private assets: videos, documents, and other file types
    return this.privateBucket;
  }

  /**
   * Generate a presigned URL for uploading assets to S3
   *
   * @param options - Upload URL generation options
   * @returns Upload URL result with expiration time
   */
  public async generateUploadUrl(
    options: S3UploadUrlOptions,
  ): Promise<S3UploadUrlResult> {
    try {
      const {
        objectKey,
        bucketName,
        contentType,
        contentLength,
        expirySeconds = ASSET_CONFIG.UPLOAD_EXPIRY_SECONDS,
        metadata,
      } = options;

      const putObjectParams: PutObjectCommandInput = {
        Bucket: bucketName,
        Key: objectKey,
        ContentType: contentType,
        ContentLength: contentLength,
        Metadata: metadata || {},
      };

      const command = new PutObjectCommand(putObjectParams);

      const url: string = await getSignedUrl(this.s3Client, command, {
        expiresIn: expirySeconds,
      });

      const expiresAt: Date = new Date(Date.now() + expirySeconds * 1000);

      this.logger.debug(
        `Generated upload URL for ${objectKey} in bucket ${bucketName}`,
      );

      return { url, expiresAt, bucketName, objectKey };
    } catch (error) {
      this.logger.error(
        `Failed to generate upload URL: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        ERROR_MESSAGES.UPLOAD_URL_GENERATION_FAILED,
      );
    }
  }

  /**
   * Generate a presigned URL for downloading assets from S3
   *
   * @param options - Download URL generation options
   * @returns Download URL result with expiration time
   */
  public async generateDownloadUrl(
    options: S3DownloadUrlOptions,
  ): Promise<S3DownloadUrlResult> {
    try {
      const {
        objectKey,
        bucketName,
        fileName,
        expirySeconds = ASSET_CONFIG.DOWNLOAD_EXPIRY_SECONDS,
      } = options;

      const getObjectParams: GetObjectCommandInput = {
        Bucket: bucketName,
        Key: objectKey,
      };

      // Add content disposition if a filename is provided
      if (fileName) {
        const encodedFileName = encodeURIComponent(fileName);
        getObjectParams.ResponseContentDisposition = `attachment; filename="${encodedFileName}"`;
      }

      const command = new GetObjectCommand(getObjectParams);

      const url: string = await getSignedUrl(this.s3Client, command, {
        expiresIn: expirySeconds,
      });

      const expiresAt: Date = new Date(Date.now() + expirySeconds * 1000);

      this.logger.debug(
        `Generated download URL for ${objectKey} in bucket ${bucketName}`,
      );

      return { url, expiresAt };
    } catch (error) {
      this.logger.error(
        `Failed to generate download URL: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        ERROR_MESSAGES.DOWNLOAD_URL_GENERATION_FAILED.replace(
          "%s",
          options.objectKey,
        ),
      );
    }
  }

  /**
   * Delete an object from S3 storage
   *
   * @param bucketName - Name of the bucket
   * @param objectKey - Key of the object to delete
   * @returns Whether the deletion was successful
   */
  public async deleteObject(
    bucketName: string,
    objectKey: string,
  ): Promise<boolean> {
    try {
      const command = new DeleteObjectCommand({
        Bucket: bucketName,
        Key: objectKey,
      });

      await this.s3Client.send(command);

      this.logger.debug(
        `Deleted object ${objectKey} from bucket ${bucketName}`,
      );

      return true;
    } catch (error) {
      this.logger.error(
        `Failed to delete object ${objectKey} from bucket ${bucketName}: ${error.message}`,
        error.stack,
      );
      return false;
    }
  }

  public async processCallback(
    callbackDto: S3UploadCallbackDto,
  ): Promise<S3CallbackResult> {
    const { assetId, bucket, key, etag, version } = callbackDto;

    this.logger.debug(`Processing S3 callback for asset: ${assetId}`);

    // Find the asset
    const asset = await this.prisma.asset.findUnique({
      where: { id: assetId },
    });

    if (!asset) {
      const errorMessage = S3_CALLBACK_ERROR_MESSAGES.ASSET_NOT_FOUND.replace(
        "%s",
        assetId,
      );
      this.logger.error(errorMessage);
      throw new NotFoundException(errorMessage);
    }

    if (asset.bucketName !== bucket) {
      const errorMessage = S3_CALLBACK_ERROR_MESSAGES.BUCKET_MISMATCH;
      this.logger.error(
        `${errorMessage} - expected: ${asset.bucketName}, received: ${bucket}`,
      );
      return {
        assetId,
        status: asset.status,
      };
    }

    if (asset.objectKey !== key) {
      const errorMessage = S3_CALLBACK_ERROR_MESSAGES.OBJECT_KEY_MISMATCH;
      this.logger.error(
        `${errorMessage} - expected: ${asset.objectKey}, received: ${key}`,
      );
      return {
        assetId,
        status: asset.status,
      };
    }

    const existingMetadata =
      asset.metadata &&
      typeof asset.metadata === "object" &&
      !Array.isArray(asset.metadata)
        ? (asset.metadata as Record<string, unknown>)
        : {};

    try {
      const updatedAsset = await this.prisma.asset.update({
        where: { id: assetId },
        data: {
          status: AssetStatus.READY,
          metadata: {
            ...existingMetadata,
            etag,
            version,
            uploadCompletedAt: new Date().toISOString(),
          },
        },
      });

      this.logger.log(`Asset ${assetId} updated to READY status`);

      return {
        assetId,
        status: updatedAsset.status,
      };
    } catch (error) {
      const errorMessage =
        S3_CALLBACK_ERROR_MESSAGES.ASSET_UPDATE_FAILED.replace(
          "%s",
          error.message,
        );

      this.logger.error(errorMessage, error.stack);

      return {
        assetId,
        status: asset.status,
      };
    }
  }
}
