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
import {
  AssetStatus,
  AssetType,
  AssetVisibility,
  EnrollmentStatus,
} from "@prisma/client";
import { LessonDocumentDto, LessonVideoDto } from "../dto/lesson-content.dto";
import { LessonResourceDto } from "../dto/lesson-resource.dto";
import { AssetValidationService } from "./asset-validation.service";

/**
 * Lesson asset upload result
 */
export interface LessonAssetUploadResult {
  readonly assetId: string;
  readonly uploadUrl: string;
  readonly expiresAt: Date;
}

/**
 * Lesson asset download result
 */
export interface LessonAssetDownloadResult {
  readonly downloadUrl: string;
  readonly fileName: string;
  readonly mimeType: string;
  readonly fileSizeBytes: number;
  readonly expiresAt: Date;
}

/**
 * Service for handling lesson content and resources (private assets)
 */
@Injectable()
export class AssetLessonService {
  private readonly PRIVATE_BUCKET_NAME: string;
  private readonly DOWNLOAD_EXPIRY_SECONDS = 3600;

  constructor(
    private readonly prisma: PrismaService,
    private readonly s3Service: S3Service,
    private readonly muxService: MuxService,
    private readonly configService: AppConfigService,
    private readonly assetValidationService: AssetValidationService,
  ) {
    this.PRIVATE_BUCKET_NAME = this.configService.get(
      "AWS_PRIVATE_ASSET_BUCKET",
    );
  }

  /**
   * Create a lesson video asset
   */
  public async createLessonVideo(
    dto: LessonVideoDto,
  ): Promise<LessonAssetUploadResult> {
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
      // Create asset record
      const asset = await prisma.asset.create({
        data: {
          type: AssetType.VIDEO,
          status: AssetStatus.PENDING,
          visibility: AssetVisibility.PRIVATE,
          bucketName: this.PRIVATE_BUCKET_NAME,
          objectKey: `lessons/${dto.lessonId}/content/${dto.fileName}`,
          fileName: dto.fileName,
          mimeType: dto.mimeType,
          fileSizeBytes: dto.fileSizeBytes,
          altText: dto.altText,
          metadata: dto.metadata || {},
          lessons: {
            connect: {
              id: dto.lessonId,
            },
          },
        },
      });

      // For videos, use Mux for direct upload with private playback policy
      const uploadResult = await this.muxService.createDirectUpload({
        assetId: asset.id,
        fileName: asset.fileName,
        corsOrigin: "*",
        playbackPolicy: "signed",
      });

      // Update lesson to point to this asset
      await prisma.lesson.update({
        where: { id: dto.lessonId },
        data: {
          mediaAssetId: asset.id,
        },
      });

      return {
        assetId: asset.id,
        uploadUrl: uploadResult.uploadUrl,
        expiresAt: uploadResult.expiresAt,
      };
    });
  }

  /**
   * Create a lesson document asset
   */
  public async createLessonDocument(
    dto: LessonDocumentDto,
  ): Promise<LessonAssetUploadResult> {
    const validationResult = this.assetValidationService.validateAssetOptions({
      fileName: dto.fileName,
      mimeType: dto.mimeType,
      fileSizeBytes: dto.fileSizeBytes,
      type: AssetType.DOCUMENT,
    });
    if (!validationResult.isValid) {
      throw new BadRequestException(validationResult.message);
    }
    return await this.prisma.$transaction(async (prisma) => {
      // Create asset record
      const asset = await prisma.asset.create({
        data: {
          type: AssetType.DOCUMENT,
          status: AssetStatus.PENDING,
          visibility: AssetVisibility.PRIVATE,
          bucketName: this.PRIVATE_BUCKET_NAME,
          objectKey: `lessons/${dto.lessonId}/content/${dto.fileName}`,
          fileName: dto.fileName,
          mimeType: dto.mimeType,
          fileSizeBytes: dto.fileSizeBytes,
          altText: dto.altText,
          metadata: dto.metadata || {},
          lessons: {
            connect: {
              id: dto.lessonId,
            },
          },
        },
      });

      // Generate S3 upload URL
      const s3UploadResult = await this.s3Service.generateUploadUrl({
        objectKey: asset.objectKey,
        contentType: asset.mimeType,
        bucketName: this.PRIVATE_BUCKET_NAME,
        expirySeconds: 3600,
        contentLength: asset.fileSizeBytes,
      });

      // Update lesson to point to this asset
      await prisma.lesson.update({
        where: { id: dto.lessonId },
        data: {
          mediaAssetId: asset.id,
        },
      });

      return {
        assetId: asset.id,
        uploadUrl: s3UploadResult.url,
        expiresAt: s3UploadResult.expiresAt,
      };
    });
  }

  /**
   * Create a lesson resource asset (supplementary materials)
   */
  public async createLessonResource(
    dto: LessonResourceDto,
  ): Promise<LessonAssetUploadResult> {
    const validationResult = this.assetValidationService.validateAssetOptions({
      fileName: dto.fileName,
      mimeType: dto.mimeType,
      fileSizeBytes: dto.fileSizeBytes,
      type: AssetType.DOCUMENT,
    });
    if (!validationResult.isValid) {
      throw new BadRequestException(validationResult.message);
    }
    return await this.prisma.$transaction(async (prisma) => {
      const asset = await prisma.asset.create({
        data: {
          type: dto.type,
          status: AssetStatus.PENDING,
          visibility: AssetVisibility.PRIVATE,
          bucketName: this.PRIVATE_BUCKET_NAME,
          objectKey: `lessons/${dto.lessonId}/resources/${dto.fileName}`,
          fileName: dto.fileName,
          mimeType: dto.mimeType,
          fileSizeBytes: dto.fileSizeBytes,
          altText: dto.altText,
          metadata: dto.metadata || {},
        },
      });

      // Create lesson resource record
      await prisma.lessonResource.create({
        data: {
          lessonId: dto.lessonId,
          assetId: asset.id,
          title: dto.resourceTitle,
          displayOrder: dto.resourceDisplayOrder || 0,
        },
      });

      // Generate S3 upload URL - resources are always in S3
      const s3UploadResult = await this.s3Service.generateUploadUrl({
        objectKey: asset.objectKey,
        contentType: asset.mimeType,
        bucketName: this.PRIVATE_BUCKET_NAME,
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
   * Generate a download URL for a lesson asset or resource
   */
  public async generateDownloadUrl(
    assetId: string,
  ): Promise<LessonAssetDownloadResult> {
    // Find the asset
    const asset = await this.prisma.asset.findUnique({
      where: { id: assetId },
    });

    if (!asset) {
      throw new NotFoundException(`Asset with ID ${assetId} not found`);
    }

    if (!asset.isDownloadable) {
      throw new ForbiddenException("Asset is not downloadable");
    }

    // Generate a pre-signed download URL
    const downloadResult = await this.s3Service.generateDownloadUrl({
      objectKey: asset.objectKey,
      bucketName: this.PRIVATE_BUCKET_NAME,
      fileName: asset.fileName,
      expirySeconds: this.DOWNLOAD_EXPIRY_SECONDS,
    });

    return {
      downloadUrl: downloadResult.url,
      fileName: asset.fileName,
      mimeType: asset.mimeType,
      fileSizeBytes: asset.fileSizeBytes,
      expiresAt: downloadResult.expiresAt,
    };
  }

  /**
   * Get lesson resources
   */
  public async getLessonResources(lessonId: string): Promise<
    Array<{
      id: string;
      title: string;
      type: AssetType;
      assetId: string;
      displayOrder: number;
    }>
  > {
    const resources = await this.prisma.lessonResource.findMany({
      where: {
        lessonId,
        asset: {
          deletedAt: null,
        },
      },
      include: {
        asset: true,
      },
      orderBy: {
        displayOrder: "asc",
      },
    });

    return resources.map((resource) => ({
      id: resource.id,
      title: resource.title,
      type: resource.asset?.type || AssetType.DOCUMENT,
      assetId: resource.assetId,
      displayOrder: resource.displayOrder || 0,
    }));
  }

  /**
   * Get lesson video streaming data
   */
  public async getLessonVideoData(lessonId: string): Promise<{
    streamingUrl: string;
    thumbnailUrl: string;
    playbackId: string;
  }> {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: {
        mediaAsset: true,
      },
    });

    if (!lesson?.mediaAsset || lesson.mediaAsset.type !== AssetType.VIDEO) {
      return { streamingUrl: "", thumbnailUrl: "", playbackId: "" };
    }

    const asset = lesson.mediaAsset;

    // For Mux videos, generate a signed URL
    if (asset.muxPlaybackId) {
      const videoData = await this.muxService.getVideoPlaybackData(
        asset.muxPlaybackId,
        {
          private: true,
        },
      );
      return {
        streamingUrl: videoData.streamingUrl,
        thumbnailUrl: videoData.thumbnailUrl,
        playbackId: videoData.playbackId,
      };
    }

    return { streamingUrl: "", thumbnailUrl: "", playbackId: "" };
  }

  /**
   * Verify that an instructor has access to a lesson
   */
  public async verifyInstructorLessonAccess(
    instructorId: string,
    lessonId: string,
  ): Promise<void> {
    const course = await this.prisma.course.findFirst({
      where: {
        OR: [
          // Check if user is the creator
          { creatorId: instructorId },
          // Check if user is one of the instructors
          {
            instructors: {
              some: {
                instructorId: instructorId,
              },
            },
          },
        ],
        chapters: {
          some: {
            lessons: {
              some: {
                id: lessonId,
              },
            },
          },
        },
      },
    });

    if (!course) {
      throw new ForbiddenException(
        "You do not have instructor access to this lesson",
      );
    }
  }

  /**
   * Verify that a student has access to a lesson
   */
  public async verifyStudentLessonAccess(
    studentId: string,
    lessonId: string,
  ): Promise<boolean> {
    const enrollment = await this.prisma.enrollment.findFirst({
      where: {
        userId: studentId,
        status: EnrollmentStatus.ACTIVE,
        course: {
          chapters: {
            some: {
              lessons: {
                some: {
                  id: lessonId,
                },
              },
            },
          },
        },
      },
    });

    return !!enrollment;
  }
}
