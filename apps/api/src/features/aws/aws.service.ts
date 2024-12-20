import {
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  GetObjectCommand,
  S3Client,
  S3ServiceException,
} from "@aws-sdk/client-s3";
import { getSignedUrl as getCloudFrontSignedUrl } from "@aws-sdk/cloudfront-signer";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { retry } from "@lifeomic/attempt";
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  OnModuleInit,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { AwsConfig, IAwsService, SignedUrlOptions } from "./aws.types";

const MAX_KEY_LENGTH = 1024; // AWS S3 key length limit
const VALID_CONTENT_TYPES = [
  "video/mp4",
  "video/webm",
  "image/jpeg",
  "image/png",
  "image/gif",
  "application/pdf",
  "application/octet-stream",
  "application/x-mpegURL", // HLS streaming
  "application/vnd.apple.mpegurl", // MIME type for m3u8
] as const;

type ValidContentType = (typeof VALID_CONTENT_TYPES)[number];

@Injectable()
export class AwsService implements IAwsService, OnModuleInit {
  private readonly logger = new Logger(AwsService.name);
  private readonly s3Client: S3Client;
  private readonly config: AwsConfig;
  private isHealthy = false;

  constructor(private readonly configService: ConfigService) {
    const config = this.validateConfig();
    this.config = config;
    this.s3Client = this.createS3Client(config);
  }

  private validateConfig(): AwsConfig {
    try {
      const config: AwsConfig = {
        region: this.configService.getOrThrow<string>("AWS_REGION"),
        bucketName: this.configService.getOrThrow<string>("AWS_BUCKET_NAME"),
        cloudFrontUrl: this.configService.getOrThrow<string>("CLOUDFRONT_URL"),
        cloudFrontKeyPairId: this.configService.getOrThrow<string>(
          "CLOUDFRONT_KEY_PAIR_ID",
        ),
        cloudFrontPrivateKey: this.configService.getOrThrow<string>(
          "CLOUDFRONT_PRIVATE_KEY",
        ),
        accessKeyId: this.configService.getOrThrow<string>("AWS_ACCESS_KEY_ID"),
        secretAccessKey: this.configService.getOrThrow<string>(
          "AWS_SECRET_ACCESS_KEY",
        ),
      };

      // Validate CloudFront URL format
      new URL(config.cloudFrontUrl);

      return config;
    } catch (error) {
      this.logger.error("Invalid AWS configuration", error);
      throw new Error(
        "Invalid AWS configuration. Please check your environment variables.",
      );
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
      // Don't throw - allow the app to start even if S3 is temporarily unavailable
    }
  }

  private async checkS3Access(): Promise<void> {
    try {
      await this.s3Client.send(
        new ListObjectsV2Command({
          Bucket: this.config.bucketName,
          MaxKeys: 1, // Only fetch one object to minimize data transfer
        }),
      );
    } catch (error) {
      console.log(error);
      if (error instanceof S3ServiceException) {
        this.logger.error(`S3 Service Error: ${error.name} - ${error.message}`);
      }
      throw error;
    }
  }

  private validateKey(key: string): void {
    if (!key || typeof key !== "string") {
      throw new BadRequestException(
        "Invalid key: Key must be a non-empty string",
      );
    }
    if (key.length > MAX_KEY_LENGTH) {
      throw new BadRequestException(
        `Key length exceeds maximum limit of ${MAX_KEY_LENGTH} characters`,
      );
    }
    if (key.includes("..") || key.startsWith("/")) {
      throw new BadRequestException(
        "Invalid key: Key contains invalid characters or path traversal",
      );
    }
  }

  private validateContentType(
    contentType: string,
  ): asserts contentType is ValidContentType {
    if (!VALID_CONTENT_TYPES.includes(contentType as ValidContentType)) {
      throw new BadRequestException(
        `Invalid content type. Allowed types: ${VALID_CONTENT_TYPES.join(", ")}`,
      );
    }
  }

  async generateUploadUrl({
    key,
    contentType,
    expiresIn = 3600,
    isPublic = false,
  }: SignedUrlOptions): Promise<string> {
    try {
      this.validateKey(key);
      this.validateContentType(contentType);

      if (!this.isHealthy) {
        await this.checkS3Access();
      }

      const command = new PutObjectCommand({
        Bucket: this.config.bucketName,
        Key: key,
        ContentType: contentType,
        Metadata: {
          "upload-timestamp": new Date().toISOString(),
          "public-access": isPublic.toString(),
        },
      });

      return await retry(
        async () => getSignedUrl(this.s3Client, command, { expiresIn }),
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
    } catch (error) {
      this.logger.error(`Failed to generate upload URL for key: ${key}`, error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException("Failed to generate upload URL");
    }
  }

  async generateDownloadUrl(key: string, expiresIn = 3600): Promise<string> {
    try {
      this.validateKey(key);

      if (!this.isHealthy) {
        await this.checkS3Access();
      }

      // Check if object exists first
      try {
        await this.s3Client.send(
          new HeadObjectCommand({
            Bucket: this.config.bucketName,
            Key: key,
          })
        );
      } catch (error) {
        throw new BadRequestException('File not found');
      }

      const command = new GetObjectCommand({
        Bucket: this.config.bucketName,
        Key: key,
      });

      return await retry(
        async () => getSignedUrl(this.s3Client, command, { expiresIn }),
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
    } catch (error) {
      this.logger.error(
        `Failed to generate download URL for key: ${key}`,
        error,
      );
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException("Failed to generate download URL");
    }
  }

  async generateCloudFrontUrl(key: string, expiresIn = 3600): Promise<string> {
    try { 
      this.validateKey(key);

      const url = new URL(key, this.config.cloudFrontUrl);
      const dateLessThan = new Date();
      dateLessThan.setSeconds(dateLessThan.getSeconds() + expiresIn);

      return await retry(
        async () =>
          getCloudFrontSignedUrl({
            url: url.toString(),
            keyPairId: this.config.cloudFrontKeyPairId,
            privateKey: this.config.cloudFrontPrivateKey,
            dateLessThan: dateLessThan.toISOString(),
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
    } catch (error) {
      this.logger.error(
        `Failed to generate CloudFront URL for key: ${key}`,
        error,
      );
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException(
        "Failed to generate CloudFront URL",
      );
    }
  }

  getPublicUrl(key: string): string {
    try {
      this.validateKey(key);
      const url = new URL(key, this.config.cloudFrontUrl);
      return url.toString();
    } catch (error) {
      this.logger.error(`Failed to generate public URL for key: ${key}`, error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException("Failed to generate public URL");
    }
  }

  // Health check method for monitoring
  async isServiceHealthy(): Promise<boolean> {
    try {
      await this.checkS3Access();
      this.isHealthy = true;
      return true;
    } catch (_error) {
      this.isHealthy = false;
      return false;
    }
  }
}
