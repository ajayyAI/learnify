import { AdminOnly } from '@/core/decorators';
import { Roles } from '@/core/decorators/roles.decorator';
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { AssetCleanupService } from './cleanup.service';

/**
 * Request DTO for manual asset cleanup
 */
class ManualAssetCleanupRequestDto {
  /**
   * Hours to consider pending assets as stale
   */
  pendingAssetRetentionHours?: number;

  /**
   * Days to retain failed assets before soft-deletion
   */
  failedAssetRetentionDays?: number;

  /**
   * Days to retain soft-deleted assets before permanent deletion
   */
  deletedAssetRetentionDays?: number;

  /**
   * Days to retain orphaned assets before soft-deletion
   */
  orphanedAssetRetentionDays?: number;

  /**
   * Whether to delete assets from S3 storage
   */
  enableS3Deletion?: boolean;
}

/**
 * Request DTO for manual webhook cleanup
 */
class ManualWebhookCleanupRequestDto {
  /**
   * Number of days to retain successfully processed webhook events
   * @example 30
   */
  readonly successfulRetentionDays?: number;

  /**
   * Number of days to retain failed webhook events
   * @example 90
   */
  readonly failedRetentionDays?: number;

  /**
   * Number of days to retain pending webhook events
   * @example 7
   */
  readonly pendingRetentionDays?: number;
}

/**
 * Response DTO for manual asset cleanup
 */
class ManualAssetCleanupResponseDto {
  /**
   * Number of stale pending assets processed
   */
  stalePendingCount: number;

  /**
   * Number of failed assets processed
   */
  failedCount: number;

  /**
   * Number of deleted assets processed
   */
  deletedCount: number;

  /**
   * Number of orphaned assets processed
   */
  orphanedCount: number;

  /**
   * Total number of assets processed
   */
  totalProcessed: number;
}

/**
 * Response DTO for manual webhook cleanup
 */
class ManualWebhookCleanupResponseDto {
  /**
   * Number of successful webhook events deleted
   */
  readonly successfulCount: number = 0;

  /**
   * Number of failed webhook events deleted
   */
  readonly failedCount: number = 0;

  /**
   * Number of pending webhook events deleted
   */
  readonly pendingCount: number = 0;

  /**
   * Total number of webhook events deleted
   */
  readonly totalDeleted: number = 0;
}

/**
 * Controller for asset cleanup operations
 * Provides endpoints for manual triggering of asset cleanup processes
 */
@ApiTags('Admin - Cleanup')
@AdminOnly()
@Controller({ path: 'admin/cleanup', version: '1' })
export class AssetCleanupController {
  private readonly logger = new Logger(AssetCleanupController.name);

  constructor(private readonly assetCleanupService: AssetCleanupService) {}

  /**
   * Manually trigger asset cleanup process
   * This endpoint is restricted to admin users only
   */
  @Post('assets')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Manually trigger asset cleanup process' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Asset cleanup triggered successfully',
    type: ManualAssetCleanupResponseDto,
  })
  async triggerManualAssetCleanup(
    @Body() request: ManualAssetCleanupRequestDto,
  ): Promise<ManualAssetCleanupResponseDto> {
    this.logger.log('Manual asset cleanup triggered by admin');

    const {
      pendingAssetRetentionHours,
      failedAssetRetentionDays,
      deletedAssetRetentionDays,
      orphanedAssetRetentionDays,
      enableS3Deletion,
    } = request;

    const result = await this.assetCleanupService.manualCleanup({
      pendingAssetRetentionHours,
      failedAssetRetentionDays,
      deletedAssetRetentionDays,
      orphanedAssetRetentionDays,
      enableS3Deletion,
    });

    const totalProcessed =
      result.stalePendingCount +
      result.failedCount +
      result.deletedCount +
      result.orphanedCount;

    this.logger.log(
      `Manual asset cleanup completed: ${totalProcessed} assets processed`,
    );

    return {
      stalePendingCount: result.stalePendingCount,
      failedCount: result.failedCount,
      deletedCount: result.deletedCount,
      orphanedCount: result.orphanedCount,
      totalProcessed,
    };
  }

  /**
   * Manually trigger webhook events cleanup
   * This endpoint is restricted to admin users only
   */
  @Post('webhooks')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Manually trigger webhook events cleanup' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Webhook cleanup triggered successfully',
    type: ManualWebhookCleanupResponseDto,
  })
  async triggerManualWebhookCleanup(
    @Body() request: ManualWebhookCleanupRequestDto,
  ): Promise<ManualWebhookCleanupResponseDto> {
    this.logger.log('Manual webhook cleanup triggered by admin');

    const result = await this.assetCleanupService.manualCleanup({
      webhookSuccessfulRetentionDays: request.successfulRetentionDays,
      webhookFailedRetentionDays: request.failedRetentionDays,
      webhookPendingRetentionDays: request.pendingRetentionDays,
    });

    const totalDeleted =
      result.webhookSuccessfulCount +
      result.webhookFailedCount +
      result.webhookPendingCount;

    this.logger.log(
      `Manual webhook cleanup completed: ${totalDeleted} webhook events processed`,
    );

    return {
      successfulCount: result.webhookSuccessfulCount,
      failedCount: result.webhookFailedCount,
      pendingCount: result.webhookPendingCount,
      totalDeleted,
    };
  }
}
