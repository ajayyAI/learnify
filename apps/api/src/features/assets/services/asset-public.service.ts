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
import { generateObjectKey } from "../utils";
import { AssetStatusService } from "./asset-status.service";
import { AssetValidationService } from "./asset-validation.service";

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

    const objectKey = generateObjectKey({
      assetType: AssetType.IMAGE,
      entityType: "course",
      purpose: "thumbnail",
      entityId: dto.courseId,
      originalFileName: dto.fileName,
    });

    return await this.prisma.$transaction(async (prisma) => {
      const asset = await prisma.asset.create({
        data: {
          type: AssetType.IMAGE,
          status: AssetStatus.PENDING,
          visibility: AssetVisibility.PUBLIC,
          bucketName: this.PUBLIC_BUCKET_NAME,
          objectKey: objectKey,
          fileName: dto.fileName,
          mimeType: dto.mimeType,
          fileSizeBytes: dto.fileSizeBytes,
          altText: dto.altText,
          isDownloadable: false,
          metadata: { ...dto.metadata, courseId: dto.courseId },
        },
      });

      const expirySeconds: number = ASSET_CONFIG.UPLOAD_EXPIRY_SECONDS;
      const s3UploadResult = await this.s3Service.generateUploadUrl({
        objectKey: asset.objectKey,
        contentType: asset.mimeType,
        bucketName: asset.bucketName,
        expirySeconds,
        contentLength: asset.fileSizeBytes,
      });

      this.logger.debug(
        `Created course thumbnail asset ${asset.id} with key ${asset.objectKey}`,
      );

      return {
        assetId: asset.id,
        uploadUrl: s3UploadResult.url,
        expiresAt: s3UploadResult.expiresAt,
      };
    });
  }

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

    const objectKey = generateObjectKey({
      assetType: AssetType.VIDEO,
      entityType: "course",
      purpose: "promo-video",
      entityId: dto.courseId,
      originalFileName: dto.fileName,
    });

    return await this.prisma.$transaction(async (prisma) => {
      const asset = await prisma.asset.create({
        data: {
          type: AssetType.VIDEO,
          status: AssetStatus.PENDING,
          visibility: AssetVisibility.PUBLIC,
          bucketName: "mux",
          objectKey: objectKey,
          fileName: dto.fileName,
          mimeType: dto.mimeType,
          fileSizeBytes: dto.fileSizeBytes,
          altText: dto.altText,
          isDownloadable: false,
          metadata: { ...dto.metadata, courseId: dto.courseId },
        },
      });

      const uploadResult = await this.muxService.createDirectUpload(
        {
          assetId: asset.id,
          fileName: asset.fileName,
          corsOrigin: "*", // TODO: Restrict this in production
          playbackPolicy: "public",
        },
        prisma,
      );

      await prisma.course.update({
        where: { id: dto.courseId },
        data: { promoVideoId: asset.id },
      });

      this.logger.debug(
        `Created course promo video asset ${asset.id} with key ${asset.objectKey}`,
      );

      return {
        assetId: asset.id,
        uploadUrl: uploadResult.uploadUrl,
        expiresAt: uploadResult.expiresAt,
      };
    });
  }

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

    const objectKey = generateObjectKey({
      assetType: AssetType.IMAGE,
      entityType: "user",
      purpose: "avatar",
      entityId: dto.userId,
      originalFileName: dto.fileName,
    });

    return await this.prisma.$transaction(async (prisma) => {
      // TODO: Delete previous avatar

      const asset = await prisma.asset.create({
        data: {
          type: AssetType.IMAGE,
          status: AssetStatus.PENDING,
          visibility: AssetVisibility.PUBLIC,
          bucketName: this.PUBLIC_BUCKET_NAME,
          objectKey: objectKey,
          fileName: dto.fileName,
          mimeType: dto.mimeType,
          fileSizeBytes: dto.fileSizeBytes,
          altText: dto.altText,
          isDownloadable: false,
          metadata: { ...dto.metadata, userId: dto.userId },
        },
      });

      const expirySeconds: number = ASSET_CONFIG.UPLOAD_EXPIRY_SECONDS;
      const s3UploadResult = await this.s3Service.generateUploadUrl({
        objectKey: asset.objectKey,
        contentType: asset.mimeType,
        bucketName: asset.bucketName,
        expirySeconds,
        contentLength: asset.fileSizeBytes,
      });

      this.logger.debug(
        `Created user avatar asset ${asset.id} for user ${dto.userId} with key ${asset.objectKey}`,
      );

      return {
        assetId: asset.id,
        uploadUrl: s3UploadResult.url,
        expiresAt: s3UploadResult.expiresAt,
      };
    });
  }

  public async getCoursePromoVideoUrls(courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: {
        promoVideo: {
          select: { muxPlaybackId: true, status: true },
        },
      },
    });

    if (
      !course?.promoVideo?.muxPlaybackId ||
      course.promoVideo.status !== AssetStatus.READY
    ) {
      this.logger.warn(
        `Promo video not found or not ready for course ${courseId}`,
      );
      return { playbackUrl: null, thumbnailUrl: null };
    }

    try {
      return await this.muxService.getVideoPlaybackData(
        course.promoVideo.muxPlaybackId,
        { private: false },
      );
    } catch (error) {
      this.logger.error(
        `Failed to get Mux playback data for promo video (course ${courseId}): ${error.message}`,
        error.stack,
      );
      return { playbackUrl: null, thumbnailUrl: null };
    }
  }

  public async confirmAssetUpload(
    assetId: string,
    user: { id: string; role: UserRole },
  ): Promise<void> {
    this.logger.debug(`Confirming public asset upload: ${assetId}`);

    const verifyOwnership = async (asset: Partial<Asset>): Promise<void> => {
      const metadata = (asset.metadata as Record<string, unknown>) || {};

      if (metadata.courseId && user.role !== UserRole.ADMIN) {
        const courseId = metadata.courseId as string;
        await this.verifyCourseEditPermission(user.id, courseId);
      } else if (metadata.userId) {
        const targetUserId = metadata.userId as string;
        if (user.role !== UserRole.ADMIN && user.id !== targetUserId) {
          throw new ForbiddenException(
            "You can only confirm your own avatar upload.",
          );
        }
        const targetUser = await this.prisma.user.findUnique({
          where: { id: targetUserId },
          select: { id: true },
        });
        if (!targetUser) {
          throw new NotFoundException(`User ${targetUserId} not found.`);
        }
      }
      // Add checks for other public asset types if needed
    };

    await this.assetStatusService.confirmAssetUpload(assetId, verifyOwnership);
    this.logger.log(`Public asset ${assetId} confirmed successfully.`);
  }

  public async deleteAsset(assetId: string): Promise<void> {
    await this.prisma.asset.delete({
      where: { id: assetId },
    });
  }

  private async verifyCourseEditPermission(
    userId: string,
    courseId: string,
  ): Promise<void> {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: {
        creatorId: true,
        instructors: { where: { instructorId: userId, canEdit: true } },
      },
    });

    if (!course) {
      throw new NotFoundException(`Course with ID ${courseId} not found`);
    }

    const isCreator = course.creatorId === userId;
    const isEditingInstructor = course.instructors.length > 0;

    if (!(isCreator || isEditingInstructor)) {
      throw new ForbiddenException(
        "You do not have permission to modify assets for this course.",
      );
    }
  }
}
