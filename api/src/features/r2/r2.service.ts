import { AppConfigService } from '@/core/config/config.service';
import {
  getErrorMessage,
  getErrorStack,
  normalizeBaseDomain,
} from '@/core/utils';
import {
  DeleteObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  PutObjectCommandInput,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl as getR2SignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import {
  ASSET_CONFIG,
  ERROR_MESSAGES,
} from '../assets/constants/asset.constants';
import { R2UploadUrlOptions, R2UploadUrlResult } from './types/r2.types';

/**
 * R2 Service - Handles all Cloudflare R2 operations for asset storage
 * Replaces S3Service with R2-optimized functionality
 * Includes CDN integration and custom domain support
 */
@Injectable()
export class R2Service {
  private readonly r2Client: S3Client;
  private readonly logger: Logger = new Logger(R2Service.name);

  private readonly accountId: string;
  private readonly publicDomain?: string;
  private readonly privateDomain?: string;
  private readonly isProduction: boolean;

  constructor(private readonly configService: AppConfigService) {
    this.accountId = this.configService.get('CLOUDFLARE_ACCOUNT_ID');
    this.publicDomain = this.configService.get('R2_PUBLIC_DOMAIN');
    this.privateDomain = this.configService.get('R2_PRIVATE_DOMAIN');
    this.isProduction = this.configService.isProd();

    // Validate production configuration
    this.validateProductionConfig();

    // R2 client configuration (S3-compatible)
    this.r2Client = new S3Client({
      region: 'auto',
      endpoint: `https://${this.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: this.configService.get('R2_ACCESS_KEY_ID'),
        secretAccessKey: this.configService.get('R2_SECRET_ACCESS_KEY'),
      },
      // R2 compatibility settings
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
      requestHandler: {
        connectionTimeout: 5000,
        socketTimeout: 30000,
      },
      forcePathStyle: true,
    });
  }

  /**
   * Generate a presigned URL for uploading assets to R2
   *
   * @param options - Upload URL generation options
   * @returns Upload URL result with expiration time
   */
  public async generateUploadUrl(
    options: R2UploadUrlOptions,
  ): Promise<R2UploadUrlResult> {
    try {
      const {
        objectKey,
        bucketName,
        contentType,
        expirySeconds = ASSET_CONFIG.UPLOAD_EXPIRY_SECONDS,
        metadata = {},
        contentLength,
      } = options;

      this.validateObjectKey(objectKey);

      const putObjectParams: PutObjectCommandInput = {
        Bucket: bucketName,
        Key: objectKey,
        ContentType: contentType,
        ContentLength: contentLength,
        Metadata: {
          ...metadata,
          'upload-source': 'api',
          'upload-timestamp': new Date().toISOString(),
        },
      };

      const command = new PutObjectCommand(putObjectParams);

      const maxExpirySeconds = this.isProduction ? 3600 : expirySeconds;

      const url: string = await getR2SignedUrl(this.r2Client, command, {
        expiresIn: Math.min(expirySeconds, maxExpirySeconds),
      });

      const expiresAt: Date = new Date(
        Date.now() + Math.min(expirySeconds, maxExpirySeconds) * 1000,
      );

      this.logger.debug(
        `Generated R2 upload URL for ${objectKey} in bucket ${bucketName} (expires: ${expiresAt.toISOString()})`,
      );

      return { url, expiresAt, bucketName, objectKey };
    } catch (error) {
      this.logger.error(
        `Failed to generate R2 upload URL: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      throw new InternalServerErrorException(
        ERROR_MESSAGES.UPLOAD_URL_GENERATION_FAILED,
      );
    }
  }

  /**
   * Generate secure download URL for assets with custom domain support
   * Always uses custom domains when available for better performance and security
   *
   * @param options - Download URL generation options
   * @returns Secure download URL result with expiration time
   */
  public generateSecureDownloadUrl(options: {
    objectKey: string;
    bucketName: string;
    fileName?: string;
    expirySeconds?: number;
  }): {
    url: string;
    expiresAt: Date;
    requiresAuth: boolean;
  } {
    try {
      const {
        objectKey,
        bucketName,
        fileName,
        expirySeconds = ASSET_CONFIG.DOWNLOAD_EXPIRY_SECONDS,
      } = options;

      this.validateObjectKey(objectKey);

      const privateBucket = this.configService.get('R2_PRIVATE_ASSET_BUCKET');
      const publicBucket = this.configService.get('R2_PUBLIC_ASSET_BUCKET');

      // Determine bucket type and security requirements
      const isPrivateBucket = bucketName === privateBucket;
      const isPublicBucket = bucketName === publicBucket;

      if (!isPrivateBucket && !isPublicBucket) {
        throw new Error(`Unknown bucket: ${bucketName}`);
      }

      // Get appropriate custom domain (required for production)
      const customDomain = this.getCustomDomainForBucket(bucketName);

      if (this.isProduction && !customDomain) {
        throw new Error(
          `Custom domain required for production bucket: ${bucketName}`,
        );
      }

      if (isPrivateBucket) {
        // Private bucket - use CloudFlare Access protected URL
        return this.generatePrivateAssetUrl(
          objectKey,
          customDomain,
          fileName,
          expirySeconds,
        );
      }
      // Public bucket - use custom domain URL
      return this.generatePublicAssetUrl(
        objectKey,
        customDomain,
        fileName,
        expirySeconds,
      );
    } catch (error) {
      this.logger.error(
        `Failed to generate secure download URL: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      throw new InternalServerErrorException(
        'Failed to generate secure download URL',
      );
    }
  }

  /**
   * Get the appropriate custom domain for a bucket
   */
  private getCustomDomainForBucket(bucketName: string): string | undefined {
    const publicBucket = this.configService.get('R2_PUBLIC_ASSET_BUCKET');
    const privateBucket = this.configService.get('R2_PRIVATE_ASSET_BUCKET');

    if (bucketName === publicBucket && this.publicDomain) {
      return this.publicDomain;
    }
    if (bucketName === privateBucket && this.privateDomain) {
      return this.privateDomain;
    }
    return undefined;
  }

  /**
   * Delete an object from R2
   *
   * @param bucketName - R2 bucket name
   * @param objectKey - Object key to delete
   * @returns Success status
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

      await this.r2Client.send(command);

      this.logger.debug(
        `Successfully deleted object ${objectKey} from R2 bucket ${bucketName}`,
      );

      return true;
    } catch (error) {
      this.logger.error(
        `Failed to delete object from R2: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      throw new InternalServerErrorException('Failed to delete object');
    }
  }

  /**
   * Get object metadata from R2
   *
   * @param objectKey - Object key
   * @param bucketName - R2 bucket name
   * @returns Object metadata
   */
  public async getObjectMetadata(objectKey: string, bucketName: string) {
    try {
      const command = new HeadObjectCommand({
        Bucket: bucketName,
        Key: objectKey,
      });

      const response = await this.r2Client.send(command);

      this.logger.debug(
        `Retrieved metadata for ${objectKey} from R2 bucket ${bucketName}`,
      );

      return {
        contentLength: response.ContentLength,
        contentType: response.ContentType,
        lastModified: response.LastModified,
        etag: response.ETag?.replace(/"/g, ''),
        metadata: response.Metadata || {},
      };
    } catch (error) {
      this.logger.error(
        `Failed to get object metadata from R2: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      throw new InternalServerErrorException('Failed to get object metadata');
    }
  }

  /**
   * Verify R2 upload by checking object exists and matches expected properties
   *
   * @param asset - Asset to verify
   */
  public async verifyR2Upload(asset: {
    id: string;
    objectKey: string;
    bucketName: string;
    fileSizeBytes: number;
    mimeType?: string;
  }): Promise<void> {
    try {
      const metadata = await this.getObjectMetadata(
        asset.objectKey,
        asset.bucketName,
      );

      // Verify file size matches
      if (metadata.contentLength !== asset.fileSizeBytes) {
        throw new Error(
          `File size mismatch. Expected: ${asset.fileSizeBytes}, Actual: ${metadata.contentLength}`,
        );
      }

      // Verify MIME type if provided
      if (asset.mimeType && metadata.contentType) {
        const isCompatible = this.isContentTypeCompatible(
          metadata.contentType,
          asset.mimeType,
        );
        if (!isCompatible) {
          throw new Error(
            `Content type mismatch. Expected: ${asset.mimeType}, Actual: ${metadata.contentType}`,
          );
        }
      }

      this.logger.debug(
        `R2 upload verification successful for asset ${asset.id}`,
      );
    } catch (error) {
      this.logger.error(
        `R2 upload verification failed for asset ${asset.id}: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      throw error;
    }
  }

  /**
   * Generate private asset URL with CloudFlare Access protection
   * Uses Cloudflare Access for authentication (equivalent to AWS OAC)
   */
  private generatePrivateAssetUrl(
    objectKey: string,
    customDomain: string | undefined,
    fileName?: string,
    expirySeconds?: number,
  ): { url: string; expiresAt: Date; requiresAuth: boolean } {
    if (!customDomain) {
      throw new Error(
        'Custom domain required for private bucket access in production',
      );
    }

    const urlBase = normalizeBaseDomain(customDomain);

    let url = `${urlBase}/${objectKey}`;

    // Add query parameters for file download
    const params = new URLSearchParams();
    if (fileName) {
      params.set('download', fileName);
    }

    // Add timestamp for cache busting and audit trail
    params.set('t', Date.now().toString());

    if (params.toString()) {
      url += `?${params.toString()}`;
    }

    const expiry = expirySeconds || 3600; // 1 hour default for private assets
    const expiresAt = new Date(Date.now() + expiry * 1000);

    this.logger.debug(
      `Generated private asset URL for ${objectKey} (expires: ${expiresAt.toISOString()})`,
    );

    return { url, expiresAt, requiresAuth: true };
  }

  /**
   * Generate public asset URL with custom domain
   */
  private generatePublicAssetUrl(
    objectKey: string,
    customDomain: string,
    fileName?: string,
    expirySeconds?: number,
  ): { url: string; expiresAt: Date; requiresAuth: boolean } {
    const urlBase = normalizeBaseDomain(customDomain);

    let url = `${urlBase}/${objectKey}`;

    if (fileName) {
      const params = new URLSearchParams({ download: fileName });
      url += `?${params.toString()}`;
    }

    // Public assets have longer expiry (or no expiry for truly public content)
    const expiry = expirySeconds || 365 * 24 * 60 * 60; // 1 year default
    const expiresAt = new Date(Date.now() + expiry * 1000);

    this.logger.debug(`Generated public asset URL for ${objectKey}`);

    return { url, expiresAt, requiresAuth: false };
  }

  /**
   * Check if content types are compatible (handles slight variations)
   */
  private isContentTypeCompatible(actual: string, expected: string): boolean {
    if (actual === expected) return true;

    // Handle common variations
    const normalizedActual = actual.toLowerCase().split(';')[0].trim();
    const normalizedExpected = expected.toLowerCase().split(';')[0].trim();

    return normalizedActual === normalizedExpected;
  }

  /**
   * SECURITY: Validate object key to prevent path traversal attacks
   */
  private validateObjectKey(objectKey: string): void {
    // Prevent path traversal
    if (objectKey.includes('..') || objectKey.includes('//')) {
      throw new Error('Invalid object key: path traversal detected');
    }

    // Validate key length (R2 limit is 1024 bytes)
    if (objectKey.length > 1024) {
      throw new Error('Object key too long (max 1024 bytes)');
    }

    // Prevent null bytes
    if (objectKey.includes('\u0000')) {
      throw new Error('Invalid object key: null bytes not allowed');
    }

    // Ensure key doesn't start with / or end with /
    if (objectKey.startsWith('/') || objectKey.endsWith('/')) {
      throw new Error('Invalid object key: cannot start or end with /');
    }
  }

  /**
   * Validate production configuration
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  private validateProductionConfig(): void {
    const isProduction = this.configService.isProd();

    if (isProduction) {
      // Validate required configuration variables for production
      const missingVars: string[] = [];

      if (!this.configService.get('CLOUDFLARE_ACCOUNT_ID'))
        missingVars.push('CLOUDFLARE_ACCOUNT_ID');
      if (!this.configService.get('R2_ACCESS_KEY_ID'))
        missingVars.push('R2_ACCESS_KEY_ID');
      if (!this.configService.get('R2_SECRET_ACCESS_KEY'))
        missingVars.push('R2_SECRET_ACCESS_KEY');
      if (!this.configService.get('R2_PUBLIC_ASSET_BUCKET'))
        missingVars.push('R2_PUBLIC_ASSET_BUCKET');
      if (!this.configService.get('R2_PRIVATE_ASSET_BUCKET'))
        missingVars.push('R2_PRIVATE_ASSET_BUCKET');
      if (!this.configService.get('R2_PUBLIC_DOMAIN'))
        missingVars.push('R2_PUBLIC_DOMAIN');
      if (!this.configService.get('R2_PRIVATE_DOMAIN'))
        missingVars.push('R2_PRIVATE_DOMAIN');

      if (missingVars.length > 0) {
        throw new Error(
          `Production requires the following configuration variables: ${missingVars.join(', ')}`,
        );
      }

      // SECURITY: Validate bucket names are different
      const publicBucket = this.configService.get('R2_PUBLIC_ASSET_BUCKET');
      const privateBucket = this.configService.get('R2_PRIVATE_ASSET_BUCKET');

      if (publicBucket === privateBucket) {
        throw new Error(
          'Public and private buckets must be different in production',
        );
      }

      // SECURITY: Validate custom domains are different
      if (this.publicDomain === this.privateDomain) {
        throw new Error(
          'Public and private domains must be different in production',
        );
      }

      // SECURITY: Validate domains are HTTPS-only
      if (this.publicDomain && !this.publicDomain.startsWith('https://')) {
        this.logger.warn('⚠️  Public domain should use HTTPS in production');
      }

      if (this.privateDomain && !this.privateDomain.startsWith('https://')) {
        this.logger.warn('⚠️  Private domain should use HTTPS in production');
      }

      this.logger.log('✅ Production R2 configuration validated');
    }
  }
}
