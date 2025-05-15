import { S3Service } from "@/features/s3/s3.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

/**
 * Base service for asset cleanup operations
 * Contains shared functionality and configuration for all cleanup operations
 */
@Injectable()
export class AssetCleanupBaseService {
  protected readonly logger = new Logger(AssetCleanupBaseService.name);

  // Default retention periods
  protected pendingAssetRetentionHours = 24;
  protected failedAssetRetentionDays = 7;
  protected deletedAssetRetentionDays = 30;
  protected orphanedAssetRetentionDays = 14;

  // Batch size for processing to avoid long-running transactions
  protected readonly batchSize: number = 100;

  // Flag to enable/disable S3 deletion
  protected enableS3Deletion = true;

  constructor(
    protected readonly prisma: PrismaService,
    protected readonly s3Service: S3Service,
    protected readonly configService: ConfigService,
  ) {
    // Override defaults with environment variables if provided
    this.pendingAssetRetentionHours = this.configService.get<number>(
      "ASSET_PENDING_RETENTION_HOURS",
      this.pendingAssetRetentionHours,
    );

    this.failedAssetRetentionDays = this.configService.get<number>(
      "ASSET_FAILED_RETENTION_DAYS",
      this.failedAssetRetentionDays,
    );

    this.deletedAssetRetentionDays = this.configService.get<number>(
      "ASSET_DELETED_RETENTION_DAYS",
      this.deletedAssetRetentionDays,
    );

    this.orphanedAssetRetentionDays = this.configService.get<number>(
      "ASSET_ORPHANED_RETENTION_DAYS",
      this.orphanedAssetRetentionDays,
    );

    this.enableS3Deletion = this.configService.get<boolean>(
      "ENABLE_S3_DELETION",
      this.enableS3Deletion,
    );
  }

  /**
   * Delete assets from S3 storage
   * This is a helper method used by the cleanup processes
   *
   * @param assets Array of assets with bucketName and objectKey
   */
  protected async deleteAssetsFromS3(
    assets: Array<{ bucketName: string; objectKey: string }>,
  ): Promise<void> {
    if (!this.enableS3Deletion) {
      return;
    }

    for (const asset of assets) {
      try {
        const { bucketName, objectKey } = asset;

        if (!(bucketName && objectKey)) {
          continue;
        }

        const success = await this.s3Service.deleteObject(
          bucketName,
          objectKey,
        );

        if (success) {
          this.logger.debug(
            `Deleted object ${objectKey} from bucket ${bucketName}`,
          );
        } else {
          this.logger.warn(
            `Failed to delete object ${objectKey} from bucket ${bucketName}`,
          );
        }
      } catch (error) {
        this.logger.error(
          `Error deleting asset from S3: ${error.message}`,
          error.stack,
        );
        // Continue with next asset even if one fails
      }
    }
  }
}
