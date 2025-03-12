import { AppConfigService } from "@/core/config/config.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  GetObjectCommandInput,
  HeadObjectCommand,
  PutObjectCommand,
  PutObjectCommandInput,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from "@nestjs/common";
import { AssetStatus, AssetType } from "@prisma/client";
import {
  ASSET_CONFIG,
  ERROR_MESSAGES,
} from "../assets/constants/asset.constants";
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

  public async getObjectMetadata(objectKey: string, bucketName: string) {
    try {
      const command = new HeadObjectCommand({
        Bucket: bucketName,
        Key: objectKey,
      });
      return await this.s3Client.send(command);
    } catch (error) {
      this.logger.error(
        `Failed to get object metadata for ${objectKey}: ${error.message}`,
        error.stack,
      );
      throw new Error(`Failed to get object metadata: ${error.message}`);
    }
  }

  /**
   * Verifies that an S3 upload was successful by checking file size and content type.
   *
   * @param asset - The asset to verify (must contain id, objectKey, bucketName, fileSizeBytes, mimeType)
   * @throws Error if verification fails
   */
  public async verifyS3Upload(asset: {
    id: string;
    objectKey: string;
    bucketName: string;
    fileSizeBytes: number;
    mimeType?: string;
  }): Promise<void> {
    this.logger.debug(
      `Verifying S3 upload for asset: ${asset.id} (${asset.objectKey})`,
    );

    try {
      // Get the metadata of the uploaded object from S3
      const { ContentLength, ContentType } = await this.getObjectMetadata(
        asset.objectKey,
        asset.bucketName,
      );

      // Compare file sizes to ensure integrity
      if (ContentLength !== asset.fileSizeBytes) {
        const errorMessage = `File size mismatch. Expected ${asset.fileSizeBytes} bytes, but received ${ContentLength} bytes`;
        this.logger.warn(errorMessage);
        throw new Error(errorMessage);
      }

      // Verify content type if available
      if (
        ContentType &&
        asset.mimeType &&
        !this.isContentTypeCompatible(ContentType, asset.mimeType)
      ) {
        const errorMessage = `Content type mismatch. Expected ${asset.mimeType}, got ${ContentType}`;
        this.logger.warn(errorMessage);
        throw new Error(errorMessage);
      }

      this.logger.debug(
        `S3 upload verified successfully for asset: ${asset.id}`,
      );
    } catch (error) {
      const errorMessage = `Upload verification failed: ${error.message}`;
      this.logger.error(errorMessage, error.stack);
      throw new Error(errorMessage);
    }
  }

  /**
   * Checks if the actual content type is compatible with the expected content type.
   * Handles cases where the content type includes parameters like charset.
   *
   * @param actual - The actual content type from S3
   * @param expected - The expected content type from the asset
   * @returns True if the content types are compatible
   */
  private isContentTypeCompatible(actual: string, expected: string): boolean {
    return actual.split(";")[0].toLowerCase() === expected.toLowerCase();
  }
}
