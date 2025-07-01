import { Injectable } from '@nestjs/common';
import { AssetStatus, Prisma } from '@prisma/client';
import { AssetCleanupBaseService } from './asset-cleanup-base.service';

/**
 * Service responsible for cleaning up orphaned assets
 * Identifies and handles assets that are not linked to any content
 */
@Injectable()
export class AssetCleanupOrphanedService extends AssetCleanupBaseService {
  /**
   * Identify and clean up orphaned assets that are not linked to any content
   * This prevents storage bloat from unused assets
   *
   * Fixed to use Prisma's built-in relations instead of raw SQL to avoid column name issues
   */
  public async cleanupOrphanedAssets(): Promise<number> {
    const threshold = new Date(
      Date.now() - this.orphanedAssetRetentionDays * 24 * 60 * 60 * 1000,
    );

    this.logger.log(
      `Cleaning up orphaned assets older than ${this.orphanedAssetRetentionDays} days`,
    );

    let processedCount = 0;
    let batchCount = 0;

    try {
      do {
        // Find orphaned assets using Prisma's type-safe query builder
        // This avoids SQL column name issues by using the ORM
        const orphanedAssets = await this.prisma.asset.findMany({
          where: {
            createdAt: { lt: threshold },
            status: AssetStatus.READY,
            deletedAt: null,
            // Check that the asset is not referenced by any related entities
            // This replaces the raw SQL query that was causing issues
            courses: {
              none: {},
            },
            lessons: {
              none: {},
            },
            lessonResources: {
              none: {},
            },
          },
          take: this.batchSize,
          select: {
            id: true,
            bucketName: true,
            objectKey: true,
          },
        });

        if (orphanedAssets.length === 0) {
          break;
        }

        const assetIds = orphanedAssets.map((asset) => asset.id);

        // Soft delete orphaned assets
        await this.prisma.asset.updateMany({
          where: { id: { in: assetIds } },
          data: {
            deletedAt: new Date(),
            metadata: {
              ...Prisma.JsonNull,
              deletionReason: 'Orphaned asset cleanup',
              orphanedCleanupAt: new Date().toISOString(),
            },
          },
        });

        batchCount = orphanedAssets.length;
        processedCount += batchCount;

        this.logger.debug(`Soft-deleted ${batchCount} orphaned assets`);
      } while (batchCount === this.batchSize);

      if (processedCount > 0) {
        this.logger.log(`Soft-deleted ${processedCount} orphaned assets`);
      } else {
        this.logger.debug('No orphaned assets found');
      }

      return processedCount;
    } catch (error) {
      this.logger.error(
        `Error cleaning up orphaned assets: ${error.message}`,
        error.stack,
      );
      return 0;
    }
  }

  /**
   * Alternative implementation using a more targeted approach if the Prisma relations
   * don't match the exact database structure. This is a fallback method.
   */
  public async cleanupOrphanedAssetsAlternative(): Promise<number> {
    const threshold = new Date(
      Date.now() - this.orphanedAssetRetentionDays * 24 * 60 * 60 * 1000,
    );

    this.logger.log(
      `Cleaning up orphaned assets (alternative method) older than ${this.orphanedAssetRetentionDays} days`,
    );

    let processedCount = 0;
    let batchCount = 0;

    try {
      // Process in batches to avoid memory issues
      do {
        // Get all assets that might be orphaned
        const potentialOrphans = await this.prisma.asset.findMany({
          where: {
            createdAt: { lt: threshold },
            status: AssetStatus.READY,
            deletedAt: null,
          },
          take: this.batchSize,
          select: {
            id: true,
            bucketName: true,
            objectKey: true,
          },
        });

        if (potentialOrphans.length === 0) {
          break;
        }

        const assetIds = potentialOrphans.map((asset) => asset.id);

        // Find assets that are used in courses (thumbnails or promo videos)
        const usedInCourses = await this.prisma.course.findMany({
          where: {
            OR: [
              { thumbnailId: { in: assetIds } },
              { promoVideoId: { in: assetIds } },
            ],
          },
          select: {
            thumbnailId: true,
            promoVideoId: true,
          },
        });

        // Find assets used in lessons
        const usedInLessons = await this.prisma.lesson.findMany({
          where: {
            mediaAssetId: { in: assetIds },
          },
          select: {
            mediaAssetId: true,
          },
        });

        // Find assets used in lesson resources
        const usedInResources = await this.prisma.lessonResource.findMany({
          where: {
            assetId: { in: assetIds },
          },
          select: {
            assetId: true,
          },
        });

        // Collect all used asset IDs
        const usedAssetIds = new Set<string>();

        usedInCourses.forEach((course) => {
          if (course.thumbnailId) usedAssetIds.add(course.thumbnailId);
          if (course.promoVideoId) usedAssetIds.add(course.promoVideoId);
        });

        usedInLessons.forEach((lesson) => {
          if (lesson.mediaAssetId) usedAssetIds.add(lesson.mediaAssetId);
        });

        usedInResources.forEach((resource) => {
          if (resource.assetId) usedAssetIds.add(resource.assetId);
        });

        // Find truly orphaned assets
        const orphanedAssetIds = assetIds.filter((id) => !usedAssetIds.has(id));

        if (orphanedAssetIds.length === 0) {
          break;
        }

        // Get complete orphaned asset objects for r2 deletion
        const _orphanedAssets = potentialOrphans.filter((asset) =>
          orphanedAssetIds.includes(asset.id),
        );

        // Soft delete orphaned assets
        await this.prisma.asset.updateMany({
          where: { id: { in: orphanedAssetIds } },
          data: {
            deletedAt: new Date(),
            metadata: {
              ...Prisma.JsonNull,
              deletionReason: 'Orphaned asset cleanup (alternative method)',
              orphanedCleanupAt: new Date().toISOString(),
            },
          },
        });

        batchCount = orphanedAssetIds.length;
        processedCount += batchCount;

        this.logger.debug(
          `Soft-deleted ${batchCount} orphaned assets (alternative method)`,
        );
      } while (batchCount === this.batchSize);

      if (processedCount > 0) {
        this.logger.log(
          `Soft-deleted ${processedCount} orphaned assets (alternative method)`,
        );
      } else {
        this.logger.debug('No orphaned assets found (alternative method)');
      }

      return processedCount;
    } catch (error) {
      this.logger.error(
        `Error cleaning up orphaned assets (alternative method): ${error.message}`,
        error.stack,
      );
      return 0;
    }
  }
}
