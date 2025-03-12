import { AppConfigService } from "@/core/config/config.service";
import { MuxService } from "@/features/mux/services/mux.service";
import { S3Service } from "@/features/s3/s3.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Logger } from "@nestjs/common";
import {
  Asset,
  AssetStatus,
  AssetType,
  AssetVisibility,
  UserRole,
} from "@prisma/client";
import { ASSET_CONFIG } from "../constants";
import { CoursePromoVideoDto } from "../dto/course-promo-video.dto";
import { CourseThumbnailDto } from "../dto/course-thumbnail.dto";
import { UserAvatarDto } from "../dto/user-avatar.dto";
import { AssetUploadResult } from "../types/asset.types";
import { AssetStatusService } from "./asset-status.service";
import { AssetValidationService } from "./asset-validation.service";

/**
 * Service for handling public assets like course thumbnails, promo videos, and user avatars.
 */
@Injectable()
export class AssetPublicService {
  private readonly PUBLIC_BUCKET_NAME: string;
  private readonly logger: Logger;

  constructor(
    private readonly prisma: PrismaService,
    private readonly s3Service: S3Service,
    private readonly muxService: MuxService,
    private readonly configService: AppConfigService,
    private readonly assetStatusService: AssetStatusService,
    private readonly assetValidationService: AssetValidationService,
  ) {
    this.PUBLIC_BUCKET_NAME = this.configService.get("AWS_PUBLIC_ASSET_BUCKET");
    this.logger = new Logger(AssetPublicService.name);
  }

  /**
   * Create a course thumbnail asset.
   * Relation update is deferred until after upload confirmation.
   *
   * @param dto - CourseThumbnailDto containing asset details.
   * @returns AssetUploadResult containing assetId, uploadUrl, and expiresAt.
   */
  public async createCourseThumbnail(
    dto: CourseThumbnailDto,
  ): Promise<AssetUploadResult> {
    const validationResult = this.assetValidationService.validateAssetOptions({
      fileName: dto.fileName,
      mimeType: dto.mimeType,
      fileSizeBytes: dto.fileSizeBytes,
      type: AssetType.IMAGE,
    });
    if (!validationResult.isValid) {
      throw new BadRequestException(validationResult.message);
    }

    return await this.prisma.$transaction(async (prisma) => {
      const uniqueSuffix: string = Date.now().toString();
      // Create asset record without immediate course connection.
      const asset = await prisma.asset.create({
        data: {
          type: AssetType.IMAGE,
          status: AssetStatus.PENDING,
          visibility: AssetVisibility.PUBLIC,
          bucketName: this.PUBLIC_BUCKET_NAME,
          objectKey: `courses/${dto.courseId}/thumbnail/${uniqueSuffix}-${dto.fileName}`,
          fileName: dto.fileName,
          mimeType: dto.mimeType,
          fileSizeBytes: dto.fileSizeBytes,
          altText: dto.altText,
          isDownloadable: false,
          metadata: { ...dto.metadata, courseId: dto.courseId },
        },
      });

      const expirySeconds: number = Number(
        ASSET_CONFIG.UPLOAD_EXPIRY_SECONDS || 3600,
      );
      // Generate S3 upload URL.
      const s3UploadResult = await this.s3Service.generateUploadUrl({
        objectKey: asset.objectKey,
        contentType: asset.mimeType,
        bucketName: asset.bucketName,
        expirySeconds,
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
   * Create a course promo video asset.
   * Relation update is deferred until after upload confirmation.
   *
   * @param dto - CoursePromoVideoDto containing asset details.
   * @returns AssetUploadResult containing assetId, uploadUrl, and expiresAt.
   */
  public async createCoursePromoVideo(
    dto: CoursePromoVideoDto,
  ): Promise<AssetUploadResult> {
    const validationResult = this.assetValidationService.validateAssetOptions({
      fileName: dto.fileName,
      mimeType: dto.mimeType,
      fileSizeBytes: dto.fileSizeBytes,
      type: AssetType.VIDEO,
    });
    if (!validationResult.isValid) {
      throw new BadRequestException(validationResult.message);
    }

    return await this.prisma.$transaction(async (prisma) => {
      const uniqueSuffix: string = Date.now().toString();
      // Create asset record without immediate course connection.
      const asset = await prisma.asset.create({
        data: {
          type: AssetType.VIDEO,
          status: AssetStatus.PENDING,
          visibility: AssetVisibility.PUBLIC,
          bucketName: this.PUBLIC_BUCKET_NAME,
          objectKey: `courses/${dto.courseId}/promo/${uniqueSuffix}-${dto.fileName}`,
          fileName: dto.fileName,
          mimeType: dto.mimeType,
          fileSizeBytes: dto.fileSizeBytes,
          altText: dto.altText,
          isDownloadable: false,
          metadata: { ...dto.metadata, courseId: dto.courseId },
        },
      });

      // For videos, use Mux for direct upload.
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
   * Create a user avatar asset without immediately updating the user's image.
   * The user record update should occur after upload confirmation.
   *
   * @param dto - UserAvatarDto containing asset details.
   * @returns AssetUploadResult containing assetId, uploadUrl, and expiresAt.
   */
  public async createUserAvatar(
    dto: UserAvatarDto,
  ): Promise<AssetUploadResult> {
    const validationResult = this.assetValidationService.validateAssetOptions({
      fileName: dto.fileName,
      mimeType: dto.mimeType,
      fileSizeBytes: dto.fileSizeBytes,
      type: AssetType.IMAGE,
    });
    if (!validationResult.isValid) {
      throw new BadRequestException(validationResult.message);
    }

    return await this.prisma.$transaction(async (prisma) => {
      // Check for an existing avatar and mark it as deleted.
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
      const uniqueSuffix: string = Date.now().toString();
      // Create new asset record in pending state.
      const asset = await prisma.asset.create({
        data: {
          type: AssetType.IMAGE,
          status: AssetStatus.PENDING,
          visibility: AssetVisibility.PUBLIC,
          bucketName: this.PUBLIC_BUCKET_NAME,
          objectKey: `users/${dto.userId}/avatar/${uniqueSuffix}-${dto.fileName}`,
          fileName: dto.fileName,
          mimeType: dto.mimeType,
          fileSizeBytes: dto.fileSizeBytes,
          altText: dto.altText,
          isDownloadable: false,
          metadata: dto.metadata || {},
        },
      });

      const expirySeconds: number = Number(
        ASSET_CONFIG.UPLOAD_EXPIRY_SECONDS || 3600,
      );
      // Generate S3 upload URL.
      const s3UploadResult = await this.s3Service.generateUploadUrl({
        objectKey: asset.objectKey,
        contentType: asset.mimeType,
        bucketName: asset.bucketName,
        expirySeconds,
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
   * Get course promo video URLs.
   *
   * @param courseId - The course ID.
   * @returns An object containing playbackUrl and thumbnailUrl.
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
   * Confirms that an asset has been successfully uploaded to S3.
   * This method verifies the upload, updates the asset status to READY,
   * and connects the asset to its related entities.
   *
   * @param assetId - The ID of the asset to confirm
   * @param user - The user performing the confirmation
   * @throws ForbiddenException if the user does not have permission to update the course
   */
  public async confirmAssetUpload(
    assetId: string,
    user: { id: string; role: UserRole },
  ): Promise<void> {
    this.logger.debug(`Confirming upload for asset: ${assetId}`);

    const verifyOwnership = async (asset: Asset): Promise<void> => {
      const metadata = (asset.metadata as Record<string, unknown>) || {};

      if (metadata.courseId) {
        const courseId = metadata.courseId as string;
        await this.verifyCourseOwnership(user.id, courseId);
      }
    };

    // Use the centralized asset confirmation service
    await this.assetStatusService.confirmAssetUpload(assetId, verifyOwnership);
  }

  /**
   * Verifies that a user owns or has permission to modify a course
   *
   * @param userId - ID of the user to check
   * @param courseId - ID of the course
   * @throws ForbiddenException if the user does not have permission
   */
  private async verifyCourseOwnership(
    userId: string,
    courseId: string,
  ): Promise<void> {
    // Check course ownership
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: { creatorId: true },
    });

    if (!course) {
      throw new NotFoundException(`Course with ID ${courseId} not found`);
    }

    if (course.creatorId !== userId) {
      throw new ForbiddenException(
        "Only the course creator can modify course assets",
      );
    }
  }
}
