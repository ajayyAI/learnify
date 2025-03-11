import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { AssetStatus } from "@prisma/client";
import {
  ASSET_STATUS_DESCRIPTIONS,
  ASSET_STATUS_TRANSITIONS,
  ERROR_MESSAGES,
  LOG_MESSAGES,
} from "../constants/asset.constants";

/**
 * Service responsible for managing asset status transitions
 * Ensures all status changes follow allowed transitions
 */
@Injectable()
export class AssetStatusService {
  private readonly logger = new Logger(AssetStatusService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Update an asset's status
   *
   * @param assetId - ID of the asset to update
   * @param newStatus - New status to set
   * @param metadata - Optional metadata to attach
   * @returns Result of the status update operation
   */
  public async updateStatus(
    assetId: string,
    newStatus: AssetStatus,
    metadata?: Record<string, unknown>,
  ) {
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

    // Validate status transition
    if (!this.isValidTransition(currentStatus, newStatus)) {
      const errorMessage = ERROR_MESSAGES.INVALID_ASSET_STATUS.replace(
        "%s",
        currentStatus,
      ).replace("%s", newStatus);
      this.logger.error(errorMessage);
      return {
        success: false,
        message: errorMessage,
        assetId,
        status: currentStatus,
        previousStatus: currentStatus,
      };
    }

    // Prepare metadata update
    const existingMetadata =
      asset.metadata &&
      typeof asset.metadata === "object" &&
      !Array.isArray(asset.metadata)
        ? (asset.metadata as Record<string, unknown>)
        : {};

    const updatedMetadata = metadata
      ? {
          ...existingMetadata,
          ...metadata,
          statusUpdatedAt: new Date().toISOString(),
        }
      : { ...existingMetadata, statusUpdatedAt: new Date().toISOString() };

    try {
      // Update the asset status
      const updatedAsset = await this.prisma.asset.update({
        where: { id: assetId },
        data: {
          status: newStatus,
          metadata: updatedMetadata,
        },
      });

      const logMessage = LOG_MESSAGES.ASSET_STATUS_UPDATED.replace(
        "%s",
        assetId,
      )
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
    } catch (error) {
      const errorMessage = `Failed to update asset status: ${error.message}`;
      this.logger.error(errorMessage);

      return {
        success: false,
        message: errorMessage,
        assetId,
        status: currentStatus,
        previousStatus: currentStatus,
      };
    }
  }

  /**
   * Check if a status transition is valid
   *
   * @param currentStatus - Current asset status
   * @param newStatus - Target status
   * @returns Whether the transition is allowed
   */
  public isValidTransition(
    currentStatus: AssetStatus,
    newStatus: AssetStatus,
  ): boolean {
    // If status is not changing, always valid
    if (currentStatus === newStatus) {
      return true;
    }

    const allowedTransitions = ASSET_STATUS_TRANSITIONS[currentStatus];
    return allowedTransitions.includes(newStatus);
  }

  /**
   * Get current status of an asset
   *
   * @param assetId - ID of the asset
   * @returns Current asset status
   */
  public async getStatus(assetId: string): Promise<AssetStatus> {
    const asset = await this.prisma.asset.findUnique({
      where: { id: assetId },
      select: { status: true },
    });

    if (!asset) {
      const errorMessage = ERROR_MESSAGES.ASSET_NOT_FOUND.replace(
        "%s",
        assetId,
      );
      this.logger.error(errorMessage);
      throw new NotFoundException(errorMessage);
    }

    return asset.status;
  }
}
