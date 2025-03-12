import { S3Service } from "@/features/s3/s3.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { Asset, AssetStatus, AssetType, Prisma } from "@prisma/client";
import {
  ASSET_STATUS_DESCRIPTIONS,
  ASSET_STATUS_TRANSITIONS,
  ERROR_MESSAGES,
  LOG_MESSAGES,
} from "../constants/asset.constants";

/**
 * Type for asset metadata to avoid using 'any'
 */
export interface AssetMetadata {
  lessonId?: string;
  courseId?: string;
  userId?: string;
  statusUpdatedAt?: string;
  [key: string]: unknown;
}

/**
 * Type for asset object used in relation updates
 */
interface AssetForRelationUpdate {
  id: string;
  metadata: AssetMetadata | null;
  objectKey: string;
}

const USER_AVATAR_PATH_REGEX = /users\/([^\/]+)\/avatar\//;

/**
 * Service responsible for managing asset status transitions.
 */
@Injectable()
export class AssetStatusService {
  private readonly logger: Logger = new Logger(AssetStatusService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly s3Service: S3Service,
  ) {}

  /**
   * Updates the status of an asset.
   *
   * @param assetId - ID of the asset to update.
   * @param newStatus - New status to set.
   * @param extraMetadata - Optional additional metadata.
   * @returns The result of the update operation.
   * @throws NotFoundException if the asset is not found.
   * @throws BadRequestException if the transition is invalid.
   */
  public async updateStatus(
    assetId: string,
    newStatus: AssetStatus,
    extraMetadata?: Record<string, unknown>,
  ): Promise<{
    success: boolean;
    message: string;
    assetId: string;
    status: AssetStatus;
    previousStatus: AssetStatus;
  }> {
    const asset = await this.prisma.asset.findUnique({
      where: { id: assetId },
    });

    if (!asset) {
      const errorMessage = ERROR_MESSAGES.ASSET_NOT_FOUND.replace(
        "%s",
        assetId,
      );
      this.logger.error(errorMessage);
      throw new NotFoundException(errorMessage);
    }

    const currentStatus = asset.status;

    if (!this.isValidTransition(currentStatus, newStatus)) {
      const errorMessage = ERROR_MESSAGES.INVALID_ASSET_STATUS.replace(
        "%s",
        currentStatus,
      ).replace("%s", newStatus);
      this.logger.error(errorMessage);
      throw new BadRequestException(errorMessage);
    }

    const existingMetadata: Record<string, unknown> =
      asset.metadata &&
      typeof asset.metadata === "object" &&
      !Array.isArray(asset.metadata)
        ? (asset.metadata as Record<string, unknown>)
        : {};

    const updatedMetadata = extraMetadata
      ? {
          ...existingMetadata,
          ...extraMetadata,
          statusUpdatedAt: new Date().toISOString(),
        }
      : { ...existingMetadata, statusUpdatedAt: new Date().toISOString() };

    const updatedAsset = await this.prisma.asset.update({
      where: { id: assetId },
      data: {
        status: newStatus,
        metadata: updatedMetadata,
      },
    });

    const logMessage = LOG_MESSAGES.ASSET_STATUS_UPDATED.replace("%s", assetId)
      .replace("%s", currentStatus)
      .replace("%s", newStatus);
    this.logger.log(logMessage);

    return {
      success: true,
      message: ASSET_STATUS_DESCRIPTIONS[newStatus],
      assetId,
      status: updatedAsset.status,
      previousStatus: currentStatus,
    };
  }

  /**
   * Checks whether a transition between statuses is allowed.
   *
   * @param currentStatus - Current asset status.
   * @param newStatus - Target asset status.
   * @returns True if the transition is allowed, false otherwise.
   */
  public isValidTransition(
    currentStatus: AssetStatus,
    newStatus: AssetStatus,
  ): boolean {
    if (currentStatus === newStatus) return true;
    const allowedTransitions = ASSET_STATUS_TRANSITIONS[currentStatus];
    return allowedTransitions.includes(newStatus);
  }

  /**
   * Updates relations between assets and other entities when an asset becomes ready.
   *
   * @param assetId - ID of the asset to update relations for.
   * @returns Promise that resolves when relations are updated.
   */
  public async updateRelations(
    assetId: string,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    try {
      const client = tx || this.prisma;
      const asset = await client.asset.findUnique({
        where: { id: assetId },
        select: {
          id: true,
          status: true,
          type: true,
          metadata: true,
          objectKey: true,
        },
      });

      if (!asset) {
        throw new NotFoundException(`Asset ${assetId} not found`);
      }

      if (asset.status !== AssetStatus.READY) {
        this.logger.warn(
          `Cannot update relations for asset ${assetId} as it is not in READY state`,
        );
        return;
      }

      // Handle different asset types and their relations
      switch (asset.type) {
        case AssetType.VIDEO:
          await this.updateVideoRelations(
            {
              id: asset.id,
              metadata: asset.metadata as AssetMetadata | null,
              objectKey: asset.objectKey,
            },
            tx,
          );
          break;
        case AssetType.IMAGE:
          await this.updateImageRelations(
            {
              id: asset.id,
              metadata: asset.metadata as AssetMetadata | null,
              objectKey: asset.objectKey,
            },
            tx,
          );
          break;
        case AssetType.DOCUMENT: {
          const lessonResource = await client.lessonResource.findFirst({
            where: { assetId: asset.id },
          });

          if (lessonResource) {
            this.logger.log(
              `Internal lesson resource linked for asset ${asset.id}`,
            );
          } else {
            this.logger.warn(
              `No lesson resource found for document asset ${asset.id}`,
            );
          }
          break;
        }
        case AssetType.AUDIO:
        case AssetType.OTHER:
          // Resources are already connected during creation in the AssetLessonService
          // No additional relation updates needed for these types
          break;
        default:
          this.logger.warn(
            `No relation update logic for asset type ${asset.type}`,
          );
      }

      this.logger.log(`Relations updated for asset ${assetId}`);
    } catch (error) {
      this.logger.error(
        `Failed to update relations for asset ${assetId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Update relations for video assets (lesson videos, course promo videos)
   */
  private async updateVideoRelations(
    asset: AssetForRelationUpdate,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    const metadata = asset.metadata || {};
    const client = tx || this.prisma;

    // Update lesson media asset (video)
    if (metadata.lessonId) {
      await client.lesson.update({
        where: { id: metadata.lessonId },
        data: { mediaAssetId: asset.id },
      });
      this.logger.log(
        `Updated lesson ${metadata.lessonId} with mediaAssetId ${asset.id}`,
      );
    }

    // Update course promo video
    if (metadata.courseId) {
      await client.course.update({
        where: { id: metadata.courseId },
        data: { promoVideoId: asset.id },
      });
      this.logger.log(
        `Updated course ${metadata.courseId} with promoVideoId ${asset.id}`,
      );
    }
  }

  /**
   * Update relations for image assets (user avatars, course thumbnails)
   */
  private async updateImageRelations(
    asset: AssetForRelationUpdate,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    const metadata = asset.metadata || {};
    const objectKey = asset.objectKey;

    const client = tx || this.prisma;

    // Update user avatar
    if (objectKey.includes("/users/") && objectKey.includes("/avatar/")) {
      // Extract userId from objectKey or metadata
      const userId = metadata.userId || this.extractUserIdFromPath(objectKey);

      if (userId) {
        await client.user.update({
          where: { id: userId },
          data: { image: objectKey }, // Using the correct field based on schema
        });
        this.logger.log(`Updated user ${userId} with avatar ${asset.id}`);
      }
    }

    // Update course thumbnail
    if (metadata.courseId && objectKey.includes("/thumbnail/")) {
      await client.course.update({
        where: { id: metadata.courseId },
        data: { thumbnailId: asset.id }, // Connect to asset ID using the correct field name
      });
      this.logger.log(
        `Updated course ${metadata.courseId} with thumbnail ${asset.id}`,
      );
    }
  }

  /**
   * Extract user ID from object key path
   * Expected format: users/{userId}/avatar/...
   */
  private extractUserIdFromPath(objectKey: string): string | null {
    const matches = objectKey.match(USER_AVATAR_PATH_REGEX);
    return matches ? matches[1] : null;
  }

  /**
   * Confirms that an asset has been successfully uploaded and updates its status.
   * For video assets, this also starts MUX processing.
   * For document assets, this verifies the upload to S3.
   *
   * @param assetId - ID of the asset to confirm
   * @param verifyOwnership - Optional function to verify the user has access to the asset
   * @throws NotFoundException if the asset is not found
   * @throws BadRequestException if the asset is not in a valid state for confirmation
   * @throws ForbiddenException if the user does not have access to confirm the asset
   */
  public async confirmAssetUpload(
    assetId: string,
    verifyOwnership?: (asset: Partial<Asset>) => Promise<void>,
  ): Promise<void> {
    this.logger.debug(`Confirming upload for asset: ${assetId}`);

    // Get the asset with additional data needed for confirmation
    const asset = await this.prisma.asset.findUnique({
      where: { id: assetId },
      select: {
        id: true,
        status: true,
        type: true,
        objectKey: true,
        bucketName: true,
        mimeType: true,
        fileSizeBytes: true,
        metadata: true,
        visibility: true,
      },
    });

    if (!asset) {
      const errorMessage = ERROR_MESSAGES.ASSET_NOT_FOUND.replace(
        "%s",
        assetId,
      );
      this.logger.warn(errorMessage);
      throw new NotFoundException(errorMessage);
    }

    // Ensure asset is in the correct state for confirmation
    if (asset.status !== AssetStatus.PENDING) {
      const errorMessage = ERROR_MESSAGES.INVALID_ASSET_STATUS.replace(
        "%s",
        asset.status,
      ).replace("%s", AssetStatus.PENDING);
      this.logger.warn(errorMessage);
      throw new BadRequestException(errorMessage);
    }

    try {
      // If there's a verification function, run it
      if (verifyOwnership) {
        await verifyOwnership(asset);
      }

      // Process based on asset type
      if (asset.type === AssetType.VIDEO) {
        this.logger.debug(
          `Asset ${assetId} is a video, skipping S3 verification`,
        );
        return;
      }

      // For non-video assets, verify the S3 upload immediately
      await this.s3Service.verifyS3Upload({
        id: asset.id,
        objectKey: asset.objectKey,
        bucketName: asset.bucketName,
        fileSizeBytes: asset.fileSizeBytes,
        mimeType: asset.mimeType,
      });

      // Update asset status to READY
      await this.updateStatus(assetId, AssetStatus.READY);

      // Update asset relations now that it's ready
      await this.updateRelations(assetId);

      this.logger.debug(
        `Asset ${assetId} verified and set to READY status with relations updated. Asset upload confirmation completed for ${assetId}`,
      );
    } catch (error) {
      // Update asset status to FAILED if confirmation fails
      const updatedMetadata = {
        ...((asset.metadata as Record<string, unknown>) || {}),
      };
      updatedMetadata.error = error.message;
      updatedMetadata.errorTimestamp = new Date().toISOString();

      await this.updateStatus(
        assetId,
        AssetStatus.FAILED,
        updatedMetadata as AssetMetadata,
      );

      this.logger.error(
        `Failed to confirm asset upload: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}
