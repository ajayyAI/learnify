import { Roles } from "@/core/decorators/roles.decorator";
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
} from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { EnhancedAssetCleanupService } from "../services/enhanced-asset-cleanup.service";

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
 * Controller for asset cleanup operations
 * Provides endpoints for manual triggering of asset cleanup processes
 */
@ApiTags("assets")
@Controller({ path: "assets", version: "1" })
export class AssetCleanupController {
  private readonly logger = new Logger(AssetCleanupController.name);

  constructor(
    private readonly assetCleanupService: EnhancedAssetCleanupService,
  ) {}

  /**
   * Manually trigger asset cleanup process
   * This endpoint is restricted to admin users only
   */
  @Post("cleanup")
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Manually trigger asset cleanup process" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Asset cleanup triggered successfully",
    type: ManualAssetCleanupResponseDto,
  })
  async triggerManualCleanup(
    @Body() request: ManualAssetCleanupRequestDto,
  ): Promise<ManualAssetCleanupResponseDto> {
    this.logger.log("Manual asset cleanup triggered by admin");

    const {
      pendingAssetRetentionHours,
      failedAssetRetentionDays,
      deletedAssetRetentionDays,
      orphanedAssetRetentionDays,
      enableS3Deletion,
    } = request;

    const result = await this.assetCleanupService.manualCleanup(
      pendingAssetRetentionHours,
      failedAssetRetentionDays,
      deletedAssetRetentionDays,
      orphanedAssetRetentionDays,
      enableS3Deletion,
    );

    const totalProcessed =
      result.stalePendingCount +
      result.failedCount +
      result.deletedCount +
      result.orphanedCount;

    this.logger.log(
      `Manual asset cleanup completed: ${totalProcessed} assets processed`,
    );

    return {
      ...result,
      totalProcessed,
    };
  }
}
