import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { AssetStatus } from "@prisma/client";
import { ASSET_CONFIG } from "../constants/asset.constants";

/**
 * Service for cleaning up stale assets
 */
@Injectable()
export class AssetCleanupService {
  private readonly logger = new Logger(AssetCleanupService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Cleans up assets stuck in PENDING status beyond the threshold
   */
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  public async cleanupStaleAssets(): Promise<void> {
    const threshold = new Date(
      Date.now() - ASSET_CONFIG.STALE_PENDING_THRESHOLD_HOURS * 60 * 60 * 1000,
    );
    const staleAssets = await this.prisma.asset.findMany({
      where: { status: AssetStatus.PENDING, createdAt: { lt: threshold } },
    });

    if (staleAssets.length === 0) return;

    await this.prisma.asset.updateMany({
      where: { id: { in: staleAssets.map((asset) => asset.id) } },
      data: { status: AssetStatus.FAILED },
    });

    this.logger.log(`Marked ${staleAssets.length} stale assets as FAILED`);
  }
}
