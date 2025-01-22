import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { Asset, AssetStatus, AssetType, Prisma } from '@prisma/client';

interface CreateAssetParams {
  file: Express.Multer.File;
  type: AssetType;
  bucket: string;
  key: string;
  metadata?: Record<string, any>;
}

@Injectable()
export class AssetsService {
  private readonly logger = new Logger(AssetsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create({ file, type, bucket, key, metadata }: CreateAssetParams): Promise<Asset> {
    try {
      // Create asset record in database
      const asset = await this.prisma.asset.create({
        data: {
          type,
          status: AssetStatus.PENDING,
          bucket,
          key,
          filename: file.originalname,
          mimeType: file.mimetype,
          size: file.size,
          metadata: metadata || {},
        },
      });

      this.logger.debug(`Created asset: ${asset.id}`);
      return asset;
    } catch (error) {
      this.logger.error(`Failed to create asset: ${error.message}`, error.stack);
      throw new BadRequestException(`Failed to create asset: ${error.message}`);
    }
  }

  async findOne(id: string): Promise<Asset> {
    const asset = await this.prisma.asset.findUnique({
      where: { id },
      include: {
        videoDetails: true,
      },
    });

    if (!asset) {
      throw new BadRequestException(`Asset with ID ${id} not found`);
    }

    return asset;
  }

  async updateStatus(id: string, status: AssetStatus): Promise<Asset> {
    return this.prisma.asset.update({
      where: { id },
      data: { status },
    });
  }

  async updateVideoDetails(
    id: string,
    data: {
      muxAssetId: string;
      muxPlaybackId?: string;
      duration?: number;
      thumbnailUrl?: string;
      aspectRatio?: string;
    },
  ): Promise<Asset> {
    return this.prisma.$transaction(async (tx) => {
      // Update or create video details
      await tx.videoAsset.upsert({
        where: { assetId: id },
        create: {
          assetId: id,
          ...data,
        },
        update: data,
      });

      // Update asset status to READY if it was PROCESSING
      const asset = await tx.asset.findUnique({ where: { id } });
      if (asset?.status === AssetStatus.PROCESSING) {
        await tx.asset.update({
          where: { id },
          data: { status: AssetStatus.READY },
        });
      }

      return this.findOne(id);
    });
  }

  async delete(id: string): Promise<Asset> {
    try {
      const asset = await this.prisma.asset.delete({
        where: { id },
      });

      // Here you would also implement deletion of the actual file
      // from your storage system (e.g., S3, GCS, etc.)

      return asset;
    } catch (error) {
      this.logger.error(`Failed to delete asset: ${error.message}`, error.stack);
      throw new BadRequestException(`Failed to delete asset: ${error.message}`);
    }
  }

  async findMany(ids: string[]): Promise<Asset[]> {
    return this.prisma.asset.findMany({
      where: {
        id: {
          in: ids,
        },
      },
      include: {
        videoDetails: true,
      },
    });
  }

  async softDelete(id: string): Promise<Asset> {
    return this.prisma.asset.update({
      where: { id },
      data: {
        deletedAt: new Date(),
      },
    });
  }
}
