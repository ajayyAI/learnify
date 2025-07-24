import { AppConfigService } from '@/core/config/config.service';
import { generateAssetUrl } from '@/core/utils/assets/asset-url.utils';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  Asset,
  AssetStatus,
  AssetType,
  Prisma,
  PublishStatus,
  ResourceType,
} from '@prisma/client';
import {
  ASSET_STATUS_TRANSITIONS,
  ERROR_MESSAGES,
  LOG_MESSAGES,
} from '../constants/asset.constants';

export interface AssetMetadata {
  lessonId?: string;
  courseId?: string;
  userId?: string;
  statusUpdatedAt?: string;
  error?: string;
  errorTimestamp?: string;
  [key: string]: unknown;
}

interface AssetForRelationUpdate
  extends Pick<
    Asset,
    'id' | 'status' | 'type' | 'objectKey' | 'muxPlaybackId' | 'duration'
  > {
  metadata: Prisma.JsonValue;
}

/**
 * Simplified Asset Status Service
 * Handles status updates and relation management triggered by webhooks
 */
@Injectable()
export class AssetStatusService {
  private readonly logger: Logger = new Logger(AssetStatusService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: AppConfigService,
  ) {}

  /**
   * Update asset status with proper validation
   */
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
        '%s',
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
      const errorMessage = `Invalid status transition for asset ${assetId} from ${currentStatus} to ${newStatus}. Allowed: ${ASSET_STATUS_TRANSITIONS[currentStatus].join(', ')}`;
      this.logger.error(errorMessage);
      throw new BadRequestException(errorMessage);
    }

    const existingMetadata =
      asset.metadata && typeof asset.metadata === 'object'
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
        '%s',
        assetId,
      )
        .replace('%s', currentStatus)
        .replace('%s', newStatus);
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

  /**
   * Check if status transition is valid
   */
  public isValidTransition(
    currentStatus: AssetStatus,
    newStatus: AssetStatus,
  ): boolean {
    const allowedTransitions = ASSET_STATUS_TRANSITIONS[currentStatus] || [];
    return allowedTransitions.includes(newStatus);
  }

  /**
   * Update entity relations after asset becomes ready
   */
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
          duration: true,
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
        asset.metadata && typeof asset.metadata === 'object'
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

  /**
   * Handle video asset relations (lessons and course promos)
   */
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: no
  private async updateVideoRelations(
    asset: AssetForRelationUpdate,
    metadata: AssetMetadata,
    client: Prisma.TransactionClient | PrismaService,
  ): Promise<void> {
    if (metadata.lessonId) {
      try {
        // Only assign as mediaAssetId if this is a lesson video asset (not a resource)
        // Check if this asset is already linked as a lesson resource
        const existingResource = await client.lessonResource.findFirst({
          where: { assetId: asset.id },
        });

        // If it's not a resource asset, then it's a lesson media asset
        if (existingResource) {
          this.logger.log(
            `Asset ${asset.id} is a lesson resource, not assigning as media content`,
          );
        } else {
          const updateData: { mediaAssetId: string; durationSeconds?: number } =
            {
              mediaAssetId: asset.id,
            };

          // Update lesson duration if asset has duration information
          if (asset.duration && asset.duration > 0) {
            updateData.durationSeconds = asset.duration;
            this.logger.log(
              `Updating lesson ${metadata.lessonId} duration to ${asset.duration} seconds`,
            );
          }

          await client.lesson.update({
            where: { id: metadata.lessonId },
            data: updateData,
          });

          // Update course statistics if lesson duration changed
          if (asset.duration && asset.duration > 0) {
            await this.updateCourseStatisticsFromLesson(
              metadata.lessonId,
              client,
            );
          }

          this.logger.log(
            `Linked video asset ${asset.id} as media content for lesson ${metadata.lessonId}${asset.duration ? ` with duration ${asset.duration}s` : ''}`,
          );
        }
      } catch (error) {
        this.logger.error(
          `Failed to link video asset ${asset.id} to lesson ${metadata.lessonId}: ${error.message}`,
        );
      }
    }

    if (metadata.courseId) {
      try {
        // Use updateMany so the query does not throw if the course does not exist.
        const result = await client.course.updateMany({
          where: { id: metadata.courseId },
          data: { promoVideoId: asset.id },
        });

        if (result.count === 0) {
          this.logger.warn(
            `Course ${metadata.courseId} not found while linking promo video asset ${asset.id}. Skipping without throwing.`,
          );
        } else {
          this.logger.log(
            `Linked video asset ${asset.id} as promo video for course ${metadata.courseId}`,
          );
        }
      } catch (error) {
        this.logger.error(
          `Failed to link promo video asset ${asset.id} to course ${metadata.courseId}: ${error.message}`,
        );
      }
    }
  }

  /**
   * Handle image asset relations (avatars and course thumbnails)
   */
  private async updateImageRelations(
    asset: AssetForRelationUpdate,
    metadata: AssetMetadata,
    client: Prisma.TransactionClient | PrismaService,
  ): Promise<void> {
    if (metadata.userId) {
      try {
        const url = generateAssetUrl(asset, this.configService);
        const result = await client.user.updateMany({
          where: { id: metadata.userId },
          data: { image: url },
        });

        if (result.count === 0) {
          this.logger.warn(
            `User ${metadata.userId} not found while linking avatar asset ${asset.id}. Skipping without throwing.`,
          );
        } else {
          this.logger.log(
            `Linked image asset ${asset.id} as avatar for user ${metadata.userId}`,
          );
        }
      } catch (error) {
        this.logger.error(
          `Failed to link avatar asset ${asset.id} to user ${metadata.userId}: ${error.message}`,
        );
      }
    }

    if (metadata.courseId) {
      try {
        const result = await client.course.updateMany({
          where: { id: metadata.courseId },
          data: { thumbnailId: asset.id },
        });

        if (result.count === 0) {
          this.logger.warn(
            `Course ${metadata.courseId} not found while linking thumbnail asset ${asset.id}. Skipping without throwing.`,
          );
        } else {
          this.logger.log(
            `Linked image asset ${asset.id} as thumbnail for course ${metadata.courseId}`,
          );
        }
      } catch (error) {
        this.logger.error(
          `Failed to link thumbnail asset ${asset.id} to course ${metadata.courseId}: ${error.message}`,
        );
      }
    }
  }

  /**
   * Handle resource asset relations (lesson resources)
   */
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

  /**
   * Handle asset processing failure
   */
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

  /**
   * Update course statistics based on a lesson change
   * This method finds the course from the lesson and updates statistics
   */
  private async updateCourseStatisticsFromLesson(
    lessonId: string,
    client: Prisma.TransactionClient | PrismaService,
  ): Promise<void> {
    try {
      // Get the course ID from the lesson
      const lesson = await client.lesson.findUnique({
        where: { id: lessonId },
        select: {
          chapter: {
            select: {
              courseId: true,
            },
          },
        },
      });

      if (!lesson) {
        this.logger.warn(`Lesson ${lessonId} not found for statistics update`);
        return;
      }

      const courseId = lesson.chapter.courseId;
      await this.updateCourseStatistics(courseId, client);
    } catch (error) {
      this.logger.error(
        `Failed to update course statistics from lesson ${lessonId}: ${error.message}`,
      );
      // Don't throw - this is a secondary operation that shouldn't fail the main flow
    }
  }

  /**
   * Update course statistics (duration and lesson count) based on published lessons
   */
  private async updateCourseStatistics(
    courseId: string,
    client: Prisma.TransactionClient | PrismaService,
  ): Promise<void> {
    this.logger.debug(`Updating statistics for course: ${courseId}`);

    // Aggregate published lesson statistics
    const stats = await client.lesson.aggregate({
      where: {
        chapter: {
          courseId: courseId,
        },
        status: PublishStatus.PUBLISHED,
      },
      _sum: {
        durationSeconds: true,
      },
      _count: {
        id: true,
      },
    });

    // Update course with calculated statistics
    await client.course.update({
      where: { id: courseId },
      data: {
        durationSeconds: stats._sum.durationSeconds || 0,
        lessonCount: stats._count.id || 0,
        lastContentUpdateAt: new Date(),
        updatedAt: new Date(),
      },
    });

    this.logger.debug(
      `Updated course ${courseId} statistics: ${stats._count.id} lessons, ${stats._sum.durationSeconds || 0} seconds`,
    );
  }
}
