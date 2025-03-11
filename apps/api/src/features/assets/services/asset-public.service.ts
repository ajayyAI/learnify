import { AppConfigService } from "@/core/config/config.service";
import { MuxService } from "@/features/mux/services/mux.service";
import { S3Service } from "@/features/s3/s3.service";
import { generateAssetUrl } from "@/infrastructure/assets/asset-url.utils";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable, NotFoundException } from "@nestjs/common";
import { Asset, AssetStatus, AssetType, AssetVisibility } from "@prisma/client";
import { ERROR_MESSAGES } from "../constants/asset.constants";
import { CoursePromoVideoDto } from "../dto/course-promo-video.dto";
import { CourseThumbnailDto } from "../dto/course-thumbnail.dto";
import { UserAvatarDto } from "../dto/user-avatar.dto";

/**
 * Asset upload result
 */
export interface AssetUploadResult {
  readonly assetId: string;
  readonly uploadUrl: string;
  readonly expiresAt: Date;
}

/**
 * Service for handling public assets like course thumbnails, promo videos, and user avatars
 */
@Injectable()
export class AssetPublicService {
  private readonly PUBLIC_BUCKET_NAME: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly s3Service: S3Service,
    private readonly muxService: MuxService,
    private readonly configService: AppConfigService,
  ) {
    this.PUBLIC_BUCKET_NAME = this.configService.get("AWS_PUBLIC_ASSET_BUCKET");
  }

  /**
   * Create a course thumbnail asset
   */
  public async createCourseThumbnail(
    dto: CourseThumbnailDto,
  ): Promise<AssetUploadResult> {
    return await this.prisma.$transaction(async (prisma) => {
      // Create asset record
      const asset = await prisma.asset.create({
        data: {
          type: AssetType.IMAGE,
          status: AssetStatus.PENDING,
          visibility: AssetVisibility.PUBLIC,
          bucketName: this.PUBLIC_BUCKET_NAME,
          objectKey: `courses/${dto.courseId}/thumbnail/${dto.fileName}`,
          fileName: dto.fileName,
          mimeType: dto.mimeType,
          fileSizeBytes: dto.fileSizeBytes,
          altText: dto.altText,
          isDownloadable: false,
          metadata: dto.metadata || {},
          courses: {
            connect: {
              id: dto.courseId,
            },
          },
        },
      });

      // Generate upload URL
      const s3UploadResult = await this.s3Service.generateUploadUrl({
        objectKey: asset.objectKey,
        contentType: asset.mimeType,
        bucketName: asset.bucketName,
        expirySeconds: 3600,
        contentLength: asset.fileSizeBytes,
      });

      return {
        assetId: asset.id,
        uploadUrl: s3UploadResult.url,
        expiresAt: s3UploadResult.expiresAt,
      };
    });
  }

  /**
   * Create a course promo video asset
   */
  public async createCoursePromoVideo(
    dto: CoursePromoVideoDto,
  ): Promise<AssetUploadResult> {
    return await this.prisma.$transaction(async (prisma) => {
      // Create asset record
      const asset = await prisma.asset.create({
        data: {
          type: AssetType.VIDEO,
          status: AssetStatus.PENDING,
          visibility: AssetVisibility.PUBLIC,
          bucketName: this.PUBLIC_BUCKET_NAME,
          objectKey: `courses/${dto.courseId}/promo/${dto.fileName}`,
          fileName: dto.fileName,
          mimeType: dto.mimeType,
          fileSizeBytes: dto.fileSizeBytes,
          altText: dto.altText,
          isDownloadable: false,
          metadata: dto.metadata || {},
          coursePromo: {
            connect: {
              id: dto.courseId,
            },
          },
        },
      });

      // For videos, use Mux for direct upload
      const uploadResult = await this.muxService.createDirectUpload(
        {
          assetId: asset.id,
          fileName: asset.fileName,
          corsOrigin: "*",
          playbackPolicy: "public",
        },
        prisma,
      );

      return {
        assetId: asset.id,
        uploadUrl: uploadResult.uploadUrl,
        expiresAt: uploadResult.expiresAt,
      };
    });
  }

  /**
   * Create a user avatar asset
   */
  public async createUserAvatar(
    dto: UserAvatarDto,
  ): Promise<AssetUploadResult> {
    return await this.prisma.$transaction(async (prisma) => {
      // Check if user already has an avatar and soft delete it
      const existingAvatar = await prisma.asset.findFirst({
        where: {
          objectKey: { startsWith: `users/${dto.userId}/avatar/` },
          deletedAt: null,
        },
      });

      if (existingAvatar) {
        await prisma.asset.update({
          where: { id: existingAvatar.id },
          data: { deletedAt: new Date() },
        });
      }

      // Create new asset record
      const asset = await prisma.asset.create({
        data: {
          type: AssetType.IMAGE,
          status: AssetStatus.PENDING,
          visibility: AssetVisibility.PUBLIC,
          bucketName: this.PUBLIC_BUCKET_NAME,
          objectKey: `users/${dto.userId}/avatar/${dto.fileName}`,
          fileName: dto.fileName,
          mimeType: dto.mimeType,
          fileSizeBytes: dto.fileSizeBytes,
          altText: dto.altText,
          isDownloadable: false,
          metadata: dto.metadata || {},
        },
      });

      // Generate upload URL
      const s3UploadResult = await this.s3Service.generateUploadUrl({
        objectKey: asset.objectKey,
        contentType: asset.mimeType,
        bucketName: asset.bucketName,
        expirySeconds: 3600,
        contentLength: asset.fileSizeBytes,
      });

      // Update user profile with new avatar
      await prisma.user.update({
        where: { id: dto.userId },
        data: { image: generateAssetUrl(asset.objectKey, this.configService) },
      });

      return {
        assetId: asset.id,
        uploadUrl: s3UploadResult.url,
        expiresAt: s3UploadResult.expiresAt,
      };
    });
  }

  /**
   * Get course promo video URLs
   */
  public async getCoursePromoVideoUrls(courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: { promoVideo: true },
    });

    if (!course?.promoVideo) {
      return { playbackUrl: "", thumbnailUrl: "" };
    }

    return await this.muxService.getVideoPlaybackData(
      course.promoVideo.muxPlaybackId,
      {
        private: false,
      },
    );
  }

  /**
   * Soft delete an asset
   */
  public async deleteAsset(assetId: string): Promise<Asset> {
    // Find the asset
    const asset = await this.prisma.asset.findUnique({
      where: { id: assetId },
    });

    if (!asset) {
      throw new NotFoundException(
        ERROR_MESSAGES.ASSET_NOT_FOUND.replace("%s", assetId),
      );
    }

    // Soft delete by setting deletedAt
    return this.prisma.asset.update({
      where: { id: assetId },
      data: {
        deletedAt: new Date(),
      },
    });
  }
}
