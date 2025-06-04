import { AppConfigService } from '@/core/config/config.service';
import { getErrorMessage, getErrorStack } from '@/core/utils';
import {
  AbortMultipartUploadCommand,
  CompleteMultipartUploadCommand,
  CreateMultipartUploadCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  GetObjectCommandInput,
  HeadObjectCommand,
  PutObjectCommand,
  PutObjectCommandInput,
  S3Client,
  UploadPartCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl as getCloudFrontSignedUrl } from '@aws-sdk/cloudfront-signer';
import { getSignedUrl as getS3SignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import {
  ASSET_CONFIG,
  ERROR_MESSAGES,
} from '../assets/constants/asset.constants';
import {
  CloudFrontSignedUrlOptions,
  CloudFrontSignedUrlResult,
  S3DownloadUrlOptions,
  S3DownloadUrlResult,
  S3MultipartPartSigningOptions,
  S3MultipartPartSigningResult,
  S3MultipartUploadInitResult,
  S3MultipartUploadOptions,
  S3UploadUrlOptions,
  S3UploadUrlResult,
} from './types/s3.types';

/**
 * S3 Service - Handles all AWS S3 operations for asset storage
 * Responsible for generating presigned URLs for uploads and downloads,
 * and handling multipart uploads for large files
 */
@Injectable()
export class S3Service {
  private readonly s3Client: S3Client;
  private readonly logger: Logger = new Logger(S3Service.name);

  private readonly MIN_PART_SIZE = 5 * 1024 * 1024;
  private readonly MAX_PARTS = 10000;

  private readonly cloudFrontKeyPairId: string;
  private readonly cloudFrontPrivateKey: string;
  private readonly cloudFrontDomain: string;

  constructor(private readonly configService: AppConfigService) {
    this.s3Client = new S3Client({
      region: this.configService.get('AWS_REGION'),
      credentials: {
        accessKeyId: this.configService.get('AWS_ACCESS_KEY_ID'),
        secretAccessKey: this.configService.get('AWS_SECRET_ACCESS_KEY'),
      },
      requestHandler: {
        connectionTimeout: 5000,
        socketTimeout: 30000,
      },
    });

    this.cloudFrontKeyPairId = this.configService.get('CLOUDFRONT_KEY_PAIR_ID');
    this.cloudFrontPrivateKey = this.configService.get(
      'CLOUDFRONT_PRIVATE_KEY',
    );
    this.cloudFrontDomain = this.configService.get(
      'CLOUDFRONT_DISTRIBUTION_URL',
    );
  }

  /**
   * Generate a presigned URL for uploading assets to S3 (single-part upload)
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
        expirySeconds = ASSET_CONFIG.UPLOAD_EXPIRY_SECONDS,
        metadata = {},
      } = options;

      const putObjectParams: PutObjectCommandInput = {
        Bucket: bucketName,
        Key: objectKey,
        ContentType: contentType,
        Metadata: metadata,
      };

      const command = new PutObjectCommand(putObjectParams);

      const url: string = await getS3SignedUrl(this.s3Client, command, {
        expiresIn: expirySeconds,
      });

      const expiresAt: Date = new Date(Date.now() + expirySeconds * 1000);

      this.logger.debug(
        `Generated upload URL for ${objectKey} in bucket ${bucketName}`,
      );

      return { url, expiresAt, bucketName, objectKey };
    } catch (error) {
      this.logger.error(
        `Failed to generate upload URL: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      throw new InternalServerErrorException(
        ERROR_MESSAGES.UPLOAD_URL_GENERATION_FAILED,
      );
    }
  }

  /**
   * Initialize a multipart upload for large files
   *
   * @param options - Multipart upload options
   * @returns Multipart upload initialization result
   */
  public async initializeMultipartUpload(
    options: S3MultipartUploadOptions,
  ): Promise<S3MultipartUploadInitResult> {
    try {
      const { objectKey, bucketName, contentType, metadata = {} } = options;

      const command = new CreateMultipartUploadCommand({
        Bucket: bucketName,
        Key: objectKey,
        ContentType: contentType,
        Metadata: metadata,
      });

      const response = await this.s3Client.send(command);

      if (!response.UploadId) {
        throw new Error(
          'Failed to initialize multipart upload - no upload ID returned',
        );
      }

      this.logger.debug(
        `Initialized multipart upload for ${objectKey} in bucket ${bucketName} with ID ${response.UploadId}`,
      );

      return {
        uploadId: response.UploadId,
        bucketName,
        objectKey,
        partSize: this.MIN_PART_SIZE,
        maxParts: this.MAX_PARTS,
      };
    } catch (error) {
      this.logger.error(
        `Failed to initialize multipart upload: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      throw new InternalServerErrorException(
        'Failed to initialize multipart upload',
      );
    }
  }

  /**
   * Generate presigned URLs for uploading parts in a multipart upload
   *
   * @param options - Part signing options
   * @returns Array of signed URLs for part uploads
   */
  public async getSignedUrlsForParts(
    options: S3MultipartPartSigningOptions,
  ): Promise<S3MultipartPartSigningResult> {
    try {
      const {
        uploadId,
        bucketName,
        objectKey,
        partNumbers,
        expirySeconds = ASSET_CONFIG.UPLOAD_EXPIRY_SECONDS,
      } = options;

      // Validate part numbers
      if (!partNumbers || partNumbers.length === 0) {
        throw new BadRequestException('No part numbers provided');
      }

      if (partNumbers.some((num) => num < 1 || num > this.MAX_PARTS)) {
        throw new BadRequestException(
          `Part numbers must be between 1 and ${this.MAX_PARTS}`,
        );
      }

      const signedUrls: { [partNumber: number]: string } = {};
      const expiresAt = new Date(Date.now() + expirySeconds * 1000);

      await Promise.all(
        partNumbers.map(async (partNumber) => {
          const command = new UploadPartCommand({
            Bucket: bucketName,
            Key: objectKey,
            UploadId: uploadId,
            PartNumber: partNumber,
          });

          const url = await getS3SignedUrl(this.s3Client, command, {
            expiresIn: expirySeconds,
          });

          signedUrls[partNumber] = url;
        }),
      );

      this.logger.debug(
        `Generated ${partNumbers.length} presigned URLs for multipart upload ${uploadId}`,
      );

      return { signedUrls, expiresAt };
    } catch (error) {
      this.logger.error(
        `Failed to generate part upload URLs: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      throw new InternalServerErrorException(
        'Failed to generate part upload URLs',
      );
    }
  }

  /**
   * Complete a multipart upload after all parts have been uploaded
   *
   * @param bucketName - S3 bucket name
   * @param objectKey - Object key
   * @param uploadId - Multipart upload ID
   * @param parts - Array of {ETag, PartNumber} for uploaded parts
   * @returns Success status
   */
  public async completeMultipartUpload(
    bucketName: string,
    objectKey: string,
    uploadId: string,
    parts: { ETag: string; PartNumber: number }[],
  ): Promise<boolean> {
    try {
      const sortedParts = [...parts].sort(
        (a, b) => a.PartNumber - b.PartNumber,
      );

      const command = new CompleteMultipartUploadCommand({
        Bucket: bucketName,
        Key: objectKey,
        UploadId: uploadId,
        MultipartUpload: { Parts: sortedParts },
      });

      await this.s3Client.send(command);

      this.logger.debug(
        `Completed multipart upload for ${objectKey} in bucket ${bucketName} with ID ${uploadId}`,
      );
      return true;
    } catch (error) {
      this.logger.error(
        `Failed to complete multipart upload: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      throw new InternalServerErrorException(
        'Failed to complete multipart upload',
      );
    }
  }

  /**
   * Abort a multipart upload
   *
   * @param bucketName - S3 bucket name
   * @param objectKey - Object key
   * @param uploadId - Multipart upload ID
   * @returns Success status
   */
  public async abortMultipartUpload(
    bucketName: string,
    objectKey: string,
    uploadId: string,
  ): Promise<boolean> {
    try {
      const command = new AbortMultipartUploadCommand({
        Bucket: bucketName,
        Key: objectKey,
        UploadId: uploadId,
      });

      await this.s3Client.send(command);

      this.logger.debug(
        `Aborted multipart upload for ${objectKey} in bucket ${bucketName} with ID ${uploadId}`,
      );
      return true;
    } catch (error) {
      this.logger.error(
        `Failed to abort multipart upload: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      return false;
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

      const url: string = await getS3SignedUrl(this.s3Client, command, {
        expiresIn: expirySeconds,
      });

      const expiresAt: Date = new Date(Date.now() + expirySeconds * 1000);

      this.logger.debug(
        `Generated download URL for ${objectKey} in bucket ${bucketName}`,
      );

      return { url, expiresAt };
    } catch (error) {
      this.logger.error(
        `Failed to generate download URL: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      throw new InternalServerErrorException(
        ERROR_MESSAGES.DOWNLOAD_URL_GENERATION_FAILED.replace(
          '%s',
          options.objectKey,
        ),
      );
    }
  }

  /**
   * Generates a presigned URL for accessing an object via CloudFront.
   * Requires CloudFront distribution to be configured with a Trusted Key Group.
   *
   * @param options Options including the CloudFront URL path and expiry.
   * @returns Signed URL result with expiration time.
   */
  public generateCloudFrontSignedUrl(
    options: CloudFrontSignedUrlOptions,
  ): CloudFrontSignedUrlResult {
    const {
      objectKey,
      fileName,
      expirySeconds = ASSET_CONFIG.DOWNLOAD_EXPIRY_SECONDS,
    } = options;

    if (
      !(
        this.cloudFrontKeyPairId &&
        this.cloudFrontPrivateKey &&
        this.cloudFrontDomain
      )
    ) {
      this.logger.error(
        'Cannot generate CloudFront signed URL: Signing configuration is incomplete.',
      );
      throw new InternalServerErrorException(
        'CloudFront signing is not configured.',
      );
    }

    let cloudFrontUrl = `${this.cloudFrontDomain}/${objectKey}`;
    if (fileName) {
      const encodedDisposition = encodeURIComponent(
        `attachment; filename="${fileName}"`,
      );
      cloudFrontUrl += `?ResponseContentDisposition=${encodedDisposition}`;
    }

    try {
      const expiresAt = new Date(Date.now() + expirySeconds * 1000);
      const dateLessThan = expiresAt.toISOString();

      const signedUrl = getCloudFrontSignedUrl({
        url: cloudFrontUrl,
        keyPairId: this.cloudFrontKeyPairId,
        privateKey: this.cloudFrontPrivateKey,
        dateLessThan: dateLessThan,
      });

      this.logger.debug(
        `Generated CloudFront signed URL for: ${cloudFrontUrl}`,
      );

      return { signedUrl, expiresAt };
    } catch (error) {
      this.logger.error(
        `Failed to generate CloudFront signed URL for ${cloudFrontUrl}: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      throw new InternalServerErrorException(
        `Failed to generate secure download link for ${objectKey}.`,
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
        `Failed to delete object ${objectKey} from bucket ${bucketName}: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      return false;
    }
  }

  /**
   * Get object metadata from S3
   *
   * @param objectKey - Object key
   * @param bucketName - Bucket name
   * @returns Object metadata
   */
  public async getObjectMetadata(objectKey: string, bucketName: string) {
    try {
      const command = new HeadObjectCommand({
        Bucket: bucketName,
        Key: objectKey,
      });
      return await this.s3Client.send(command);
    } catch (error) {
      this.logger.error(
        `Failed to get object metadata for ${objectKey}: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      throw new Error(
        `Failed to get object metadata: ${getErrorMessage(error)}`,
      );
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
      const errorMessage = `Upload verification failed: ${getErrorMessage(error)}`;
      this.logger.error(errorMessage, getErrorStack(error));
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
    return actual.split(';')[0].toLowerCase() === expected.toLowerCase();
  }

  /**
   * Calculate optimal part size for a multipart upload based on file size
   *
   * @param fileSizeBytes - Total file size in bytes
   * @returns Recommended part size in bytes
   */
  public calculateOptimalPartSize(fileSizeBytes: number): number {
    if (fileSizeBytes <= this.MIN_PART_SIZE) {
      return fileSizeBytes;
    }

    const partsWithMinSize = Math.ceil(fileSizeBytes / this.MIN_PART_SIZE);

    if (partsWithMinSize <= this.MAX_PARTS) {
      return this.MIN_PART_SIZE;
    }

    const optimalPartSize = Math.ceil(fileSizeBytes / this.MAX_PARTS);
    return Math.ceil(optimalPartSize / (1024 * 1024)) * 1024 * 1024;
  }
}
