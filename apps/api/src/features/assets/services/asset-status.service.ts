import { AppConfigService } from "@/core/config/config.service";
import { S3Service } from "@/features/s3/s3.service";
import { generateAssetUrl } from "@/infrastructure/assets/asset-url.utils";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import {
  Asset,
  AssetStatus,
  AssetType,
  Prisma,
  ResourceType,
} from "@prisma/client";
import {
  ASSET_STATUS_TRANSITIONS,
  ERROR_MESSAGES,
  LOG_MESSAGES,
} from "../constants/asset.constants";

export interface AssetMetadata {
  lessonId?: string;
  courseId?: string;
  userId?: string;
  statusUpdatedAt?: string;
  error?: string;
  errorTimestamp?: string;
  pathUUID?: string;
  [key: string]: unknown;
}

interface AssetForRelationUpdate
  extends Pick<
    Asset,
    "id" | "status" | "type" | "objectKey" | "muxPlaybackId"
  > {
  metadata: Prisma.JsonValue;
}

@Injectable()
export class AssetStatusService {
  private readonly logger: Logger = new Logger(AssetStatusService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly s3Service: S3Service,
    private readonly configService: AppConfigService,
  ) {}

  public async updateStatus(
    assetId: string,
    newStatus: AssetStatus,
    extraMetadata?: Record<string, unknown>,
    tx?: Prisma.TransactionClient,
  ): Promise<{
    assetId: string;
    status: AssetStatus;
    previousStatus: AssetStatus;
  }> {
    const client = tx || this.prisma;

    const asset = await client.asset.findUnique({
      where: { id: assetId },
      select: { status: true, metadata: true },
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

    if (currentStatus === newStatus) {
      this.logger.debug(
        `Asset ${assetId} is already in status ${newStatus}. No update needed.`,
      );
      return {
        assetId,
        status: currentStatus,
        previousStatus: currentStatus,
      };
    }

    if (!this.isValidTransition(currentStatus, newStatus)) {
      const errorMessage = `Invalid status transition for asset ${assetId} from ${currentStatus} to ${newStatus}. Allowed: ${ASSET_STATUS_TRANSITIONS[currentStatus].join(", ")}`;
      this.logger.error(errorMessage);
      throw new BadRequestException(errorMessage);
    }

    const existingMetadata =
      asset.metadata && typeof asset.metadata === "object"
        ? (asset.metadata as Record<string, unknown>)
        : {};

    const updatedMetadata = {
      ...existingMetadata,
      ...(extraMetadata || {}),
      statusUpdatedAt: new Date().toISOString(),
    };

    try {
      const updatedAsset = await client.asset.update({
        where: { id: assetId },
        data: {
          status: newStatus,
          metadata: updatedMetadata as Prisma.JsonObject,
        },
        select: { status: true },
      });

      const logMessage = LOG_MESSAGES.ASSET_STATUS_UPDATED.replace(
        "%s",
        assetId,
      )
        .replace("%s", currentStatus)
        .replace("%s", newStatus);
      this.logger.log(logMessage);

      return {
        assetId,
        status: updatedAsset.status,
        previousStatus: currentStatus,
      };
    } catch (error) {
      this.logger.error(
        `Failed to update status for asset ${assetId} to ${newStatus}: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        `Failed to update asset status: ${error.message}`,
      );
    }
  }

  public isValidTransition(
    currentStatus: AssetStatus,
    newStatus: AssetStatus,
  ): boolean {
    const allowedTransitions = ASSET_STATUS_TRANSITIONS[currentStatus] || [];
    return allowedTransitions.includes(newStatus);
  }

  public async updateRelations(
    assetId: string,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    const operationDescription = `Update relations for asset ${assetId}`;
    this.logger.log(`Starting: ${operationDescription}`);

    const client = tx || this.prisma;

    try {
      const asset = await client.asset.findUnique({
        where: { id: assetId },
        select: {
          id: true,
          status: true,
          type: true,
          metadata: true,
          objectKey: true,
          muxPlaybackId: true,
        },
      });

      if (!asset) {
        throw new NotFoundException(
          `Asset ${assetId} not found during relation update.`,
        );
      }

      if (asset.status !== AssetStatus.READY) {
        this.logger.warn(
          `Skipping relation update for asset ${assetId}: Status is ${asset.status}, not READY.`,
        );
        return;
      }

      const metadata =
        asset.metadata && typeof asset.metadata === "object"
          ? (asset.metadata as AssetMetadata)
          : {};

      switch (asset.type) {
        case AssetType.VIDEO:
          await this.updateVideoRelations(asset, metadata, client);
          break;
        case AssetType.IMAGE:
          await this.updateImageRelations(asset, metadata, client);
          break;
        case AssetType.DOCUMENT:
          await this.updateResourceRelations(asset, metadata, client);
          break;
        case AssetType.AUDIO:
        case AssetType.OTHER:
          await this.updateResourceRelations(asset, metadata, client);
          break;
        default:
          this.logger.warn(
            `No specific relation update logic defined for asset type ${asset.type} (Asset ID: ${asset.id})`,
          );
      }

      this.logger.log(`Completed: ${operationDescription}`);
    } catch (error) {
      this.logger.error(
        `Failed: ${operationDescription}. Error: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        `Failed to update relations for asset ${assetId}: ${error.message}`,
      );
    }
  }

  private async updateVideoRelations(
    asset: AssetForRelationUpdate,
    metadata: AssetMetadata,
    client: Prisma.TransactionClient | PrismaService,
  ): Promise<void> {
    if (metadata.lessonId) {
      try {
        await client.lesson.update({
          where: { id: metadata.lessonId },
          data: { mediaAssetId: asset.id },
        });
        this.logger.log(
          `Linked video asset ${asset.id} as media content for lesson ${metadata.lessonId}`,
        );
      } catch (error) {
        this.logger.error(
          `Failed to link video asset ${asset.id} to lesson ${metadata.lessonId}: ${error.message}`,
        );
      }
    }

    if (metadata.courseId) {
      try {
        await client.course.update({
          where: { id: metadata.courseId },
          data: { promoVideoId: asset.id },
        });
        this.logger.log(
          `Linked video asset ${asset.id} as promo video for course ${metadata.courseId}`,
        );
      } catch (error) {
        this.logger.error(
          `Failed to link promo video asset ${asset.id} to course ${metadata.courseId}: ${error.message}`,
        );
      }
    }
  }

  private async updateImageRelations(
    asset: AssetForRelationUpdate,
    metadata: AssetMetadata,
    client: Prisma.TransactionClient | PrismaService,
  ): Promise<void> {
    if (metadata.userId) {
      try {
        const url = generateAssetUrl(asset, this.configService);
        await client.user.update({
          where: { id: metadata.userId },
          data: { image: url },
        });
        this.logger.log(
          `Linked image asset ${asset.id} as avatar for user ${metadata.userId} using key ${asset.objectKey}`,
        );
      } catch (error) {
        this.logger.error(
          `Failed to link avatar asset ${asset.id} to user ${metadata.userId}: ${error.message}`,
        );
      }
    }

    if (metadata.courseId) {
      try {
        await client.course.update({
          where: { id: metadata.courseId },
          data: { thumbnailId: asset.id },
        });
        this.logger.log(
          `Linked image asset ${asset.id} as thumbnail for course ${metadata.courseId}`,
        );
      } catch (error) {
        this.logger.error(
          `Failed to link thumbnail asset ${asset.id} to course ${metadata.courseId}: ${error.message}`,
        );
      }
    }
  }

  private async updateResourceRelations(
    asset: AssetForRelationUpdate,
    metadata: AssetMetadata,
    client: Prisma.TransactionClient | PrismaService,
  ): Promise<void> {
    try {
      const resource = await client.lessonResource.findUnique({
        where: { id: asset.id },
        select: { id: true, lessonId: true, resourceType: true },
      });

      if (resource) {
        if (resource.resourceType !== ResourceType.INTERNAL) {
          this.logger.error(
            `Asset ${asset.id} is linked to LessonResource ${resource.id}, but the resource type is ${resource.resourceType} (expected INTERNAL).`,
          );
        } else {
          this.logger.log(
            `Confirmed link between asset ${asset.id} and internal lesson resource ${resource.id} for lesson ${resource.lessonId}.`,
          );
        }
      } else if (metadata.lessonId) {
        this.logger.warn(
          `Asset ${asset.id} (Type: ${asset.type}) is ready and has lessonId ${metadata.lessonId} in metadata, but no corresponding LessonResource found linked via assetId.`,
        );
      } else {
        this.logger.debug(
          `Asset ${asset.id} (Type: ${asset.type}) is ready but not linked to any LessonResource.`,
        );
      }
    } catch (error) {
      this.logger.error(
        `Error checking/confirming relation for resource asset ${asset.id}: ${error.message}`,
      );
    }
  }

  public async confirmAssetUpload(
    assetId: string,
    verifyOwnership?: (asset: Partial<Asset>) => Promise<void>,
  ): Promise<void> {
    const operationDescription = `Confirm upload for asset ${assetId}`;
    this.logger.log(`Starting: ${operationDescription}`);

    await this.prisma.$transaction(
      // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
      async (tx) => {
        const asset = await tx.asset.findUnique({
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
          throw new NotFoundException(
            ERROR_MESSAGES.ASSET_NOT_FOUND.replace("%s", assetId),
          );
        }

        if (asset.status !== AssetStatus.PENDING) {
          if (asset.status === AssetStatus.READY) {
            this.logger.warn(
              `Attempted to confirm asset ${assetId} which is already READY.`,
            );
            throw new BadRequestException(
              `Asset ${assetId} is already in READY status.`,
            );
          }
          throw new BadRequestException(
            ERROR_MESSAGES.INVALID_ASSET_STATUS.replace(
              "%s",
              asset.status,
            ).replace("%s", AssetStatus.PENDING),
          );
        }

        if (verifyOwnership) {
          try {
            await verifyOwnership(asset);
            this.logger.debug(
              `Ownership verified for asset ${assetId} confirmation.`,
            );
          } catch (error) {
            this.logger.warn(
              `Ownership verification failed for asset ${assetId}: ${error.message}`,
            );
            if (
              error instanceof ForbiddenException ||
              error instanceof NotFoundException
            ) {
              throw error;
            }
            throw new ForbiddenException(
              `Permission denied to confirm asset ${assetId}.`,
            );
          }
        } else {
          this.logger.debug(
            `No specific ownership verification provided for asset ${assetId}. Proceeding...`,
          );
        }

        if (asset.bucketName === "mux") {
          this.logger.warn(
            `Manual confirmation attempted for Mux asset ${assetId}. This asset status is updated via Mux webhooks.`,
          );
          throw new BadRequestException(
            `Manual confirmation is not applicable for asset ${assetId} as it is processed by Mux. Status updates occur via webhooks.`,
          );
        }

        this.logger.debug(
          `Verifying S3 upload for non-video asset ${assetId}...`,
        );
        await this.s3Service.verifyS3Upload({
          id: asset.id,
          objectKey: asset.objectKey,
          bucketName: asset.bucketName,
          fileSizeBytes: asset.fileSizeBytes,
          mimeType: asset.mimeType ?? undefined,
        });
        this.logger.debug(`S3 upload verified for asset ${assetId}.`);

        await this.updateStatus(assetId, AssetStatus.READY, {}, tx);

        await this.updateRelations(assetId, tx);

        this.logger.log(`Completed: ${operationDescription}`);
      },
      {
        maxWait: 10000,
        timeout: 20000,
      },
    );
  }

  public async handleAssetProcessingFailure(
    assetId: string,
    errorMessage: string,
    errorDetails?: Record<string, unknown>,
    tx?: Prisma.TransactionClient,
  ): Promise<void> {
    const operationDescription = `Handle processing failure for asset ${assetId}`;
    this.logger.error(`${operationDescription}: ${errorMessage}`);

    const failureMetadata: Partial<AssetMetadata> = {
      error: errorMessage.substring(0, 500),
      errorTimestamp: new Date().toISOString(),
      ...(errorDetails || {}),
    };

    try {
      await this.updateStatus(assetId, AssetStatus.FAILED, failureMetadata, tx);
      this.logger.log(
        `Asset ${assetId} status updated to FAILED due to processing error.`,
      );
    } catch (updateError) {
      this.logger.error(
        `CRITICAL: Failed to update asset ${assetId} status to FAILED after a processing error. Update Error: ${updateError.message}`,
        updateError.stack,
      );
    }
  }
}
