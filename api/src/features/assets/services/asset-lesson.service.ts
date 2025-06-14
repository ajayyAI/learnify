import { AppConfigService } from '@/core/config/config.service';
import { ResourceContentType } from '@/core/types';
import { MuxService } from '@/features/mux/services/mux.service';
import { VideoPlaybackData } from '@/features/mux/types';
import { S3Service } from '@/features/s3/s3.service';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  AssetStatus,
  AssetType,
  AssetVisibility,
  EnrollmentStatus,
  PublishStatus,
  ResourceType,
  User,
  UserRole,
} from '@prisma/client';
import { ASSET_CONFIG } from '../constants';
import {
  ExternalResourceResponseDto,
  InternalResourceResponseDto,
  LessonResourceDto,
  LessonVideoDto,
  ResourceResponse,
} from '../dto';
import { AssetDownloadResult, AssetUploadResult } from '../types/asset.types';
import {
  MimeTypeUtil,
  generateObjectKey,
  mapAssetTypeToContentType,
} from '../utils';
import { AssetStatusService } from './asset-status.service';
import { AssetValidationService } from './asset-validation.service';

@Injectable()
export class AssetLessonService {
  private readonly logger = new Logger(AssetLessonService.name);
  private readonly PRIVATE_BUCKET_NAME: string;
  private readonly DOWNLOAD_EXPIRY_SECONDS: number;
  private readonly UPLOAD_EXPIRY_SECONDS: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly s3Service: S3Service,
    private readonly muxService: MuxService,
    private readonly configService: AppConfigService,
    private readonly assetValidationService: AssetValidationService,
    private readonly assetStatusService: AssetStatusService,
  ) {
    this.PRIVATE_BUCKET_NAME = this.configService.get(
      'AWS_PRIVATE_ASSET_BUCKET',
    );
    this.DOWNLOAD_EXPIRY_SECONDS = ASSET_CONFIG.DOWNLOAD_EXPIRY_SECONDS;
    this.UPLOAD_EXPIRY_SECONDS = ASSET_CONFIG.UPLOAD_EXPIRY_SECONDS;
  }

  public async createLessonVideo(
    dto: LessonVideoDto,
  ): Promise<AssetUploadResult> {
    this.logger.debug(
      `Initiating creation of lesson video for ${dto.lessonId}`,
    );

    const validationResult = this.assetValidationService.validateAssetOptions({
      fileName: dto.fileName,
      mimeType: dto.mimeType,
      fileSizeBytes: dto.fileSizeBytes,
      type: AssetType.VIDEO,
    });

    if (!validationResult.isValid) {
      this.logger.warn(
        `Lesson video validation failed: ${validationResult.message}`,
      );
      throw new BadRequestException(validationResult.message);
    }

    const objectKey = generateObjectKey({
      assetType: AssetType.VIDEO,
      entityType: 'lesson',
      purpose: 'content',
      entityId: dto.lessonId,
      originalFileName: dto.fileName,
    });

    try {
      return await this.prisma.$transaction(async (prisma) => {
        const asset = await prisma.asset.create({
          data: {
            type: AssetType.VIDEO,
            status: AssetStatus.PENDING,
            visibility: AssetVisibility.PRIVATE,
            bucketName: 'mux',
            objectKey: objectKey,
            fileName: dto.fileName,
            mimeType: dto.mimeType,
            fileSizeBytes: dto.fileSizeBytes,
            altText: dto.altText,
            isDownloadable: false,
            metadata: { ...dto.metadata, lessonId: dto.lessonId },
          },
        });

        const corsOrigins =
          this.configService.get('CORS_ORIGINS')?.split(',').filter(Boolean) ||
          [];
        const uploadResult = await this.muxService.createDirectUpload(
          {
            assetId: asset.id,
            fileName: asset.fileName,
            corsOrigin: corsOrigins.length > 0 ? corsOrigins.join(',') : '*',
            playbackPolicy: 'signed',
          },
          prisma,
        );

        await prisma.lesson.update({
          where: { id: dto.lessonId },
          data: { mediaAssetId: asset.id },
        });

        this.logger.log(
          `Created lesson video asset ${asset.id} (Mux upload) with key ${asset.objectKey}`,
        );

        return {
          assetId: asset.id,
          uploadUrl: uploadResult.uploadUrl,
          expiresAt: uploadResult.expiresAt,
        };
      });
    } catch (error) {
      this.logger.error(
        `Failed to create lesson video asset for lesson ${dto.lessonId}: ${error.message}`,
        error.stack,
      );
      throw new BadRequestException(
        `Failed to initiate lesson video upload: ${error.message}`,
      );
    }
  }

  public async createLessonResource(
    dto: LessonResourceDto,
  ): Promise<AssetUploadResult> {
    this.logger.debug(
      `Creating lesson resource for ${dto.lessonId} (Type: ${dto.resourceType})`,
    );

    try {
      if (dto.resourceType === ResourceType.EXTERNAL) {
        return await this.createExternalLessonResource(dto);
      }
      return await this.createInternalLessonResource(dto);
    } catch (error) {
      this.logger.error(
        `Failed to create lesson resource for lesson ${dto.lessonId}: ${error.message}`,
        error.stack,
      );
      throw new BadRequestException(
        `Failed to create lesson resource: ${error.message}`,
      );
    }
  }

  private async createExternalLessonResource(
    dto: LessonResourceDto,
  ): Promise<AssetUploadResult> {
    if (!dto.externalUrl) {
      throw new BadRequestException(
        'External URL is required for external resources.',
      );
    }

    return await this.prisma.$transaction(async (prisma) => {
      const resource = await prisma.lessonResource.create({
        data: {
          lessonId: dto.lessonId,
          title: dto.resourceTitle,
          resourceType: ResourceType.EXTERNAL,
          externalUrl: dto.externalUrl,
        },
      });

      this.logger.log(
        `Created external lesson resource ${resource.id} for lesson ${dto.lessonId}`,
      );

      return {
        resourceId: resource.id,
        assetId: null,
        uploadUrl: dto.externalUrl,
        expiresAt: null,
        resourceType: ResourceType.EXTERNAL,
      };
    });
  }

  private async createInternalLessonResource(
    dto: LessonResourceDto,
  ): Promise<AssetUploadResult> {
    if (!(dto.fileName && dto.mimeType && dto.fileSizeBytes)) {
      throw new BadRequestException(
        'fileName, mimeType, and fileSizeBytes are required for internal resources.',
      );
    }

    const assetType = MimeTypeUtil.getAssetTypeFromMimeType(dto.mimeType);

    const validationResult = this.assetValidationService.validateAssetOptions({
      fileName: dto.fileName,
      mimeType: dto.mimeType,
      fileSizeBytes: dto.fileSizeBytes,
      type: assetType,
    });

    if (!validationResult.isValid) {
      this.logger.warn(
        `Internal lesson resource validation failed: ${validationResult.message}`,
      );
      throw new BadRequestException(validationResult.message);
    }

    const objectKey = generateObjectKey({
      assetType: assetType,
      entityType: 'lesson_resource',
      purpose: 'attachment',
      entityId: dto.lessonId,
      originalFileName: dto.fileName,
    });

    return await this.prisma.$transaction(async (prisma) => {
      const asset = await prisma.asset.create({
        data: {
          type: assetType,
          status: AssetStatus.PENDING,
          visibility: AssetVisibility.PRIVATE,
          bucketName: this.PRIVATE_BUCKET_NAME,
          objectKey: objectKey,
          fileName: dto.fileName,
          mimeType: dto.mimeType,
          fileSizeBytes: dto.fileSizeBytes,
          altText: dto.altText,
          isDownloadable: true,
          metadata: { ...dto.metadata, lessonId: dto.lessonId },
        },
      });

      const resource = await prisma.lessonResource.create({
        data: {
          lessonId: dto.lessonId,
          assetId: asset.id,
          title: dto.resourceTitle,
          resourceType: ResourceType.INTERNAL,
        },
      });

      const s3UploadResult = await this.s3Service.generateUploadUrl({
        objectKey: asset.objectKey,
        contentType: asset.mimeType,
        bucketName: this.PRIVATE_BUCKET_NAME,
        expirySeconds: this.UPLOAD_EXPIRY_SECONDS,
        contentLength: asset.fileSizeBytes,
      });

      this.logger.log(
        `Created internal lesson resource ${resource.id} linked to asset ${asset.id} with key ${asset.objectKey}`,
      );

      return {
        assetId: asset.id,
        resourceId: resource.id,
        uploadUrl: s3UploadResult.url,
        expiresAt: s3UploadResult.expiresAt,
      };
    });
  }

  public async generateDownloadUrl(
    resourceId: string,
    user: User,
  ): Promise<AssetDownloadResult> {
    this.logger.debug(
      `Generating download URL for lesson resource: ${resourceId}`,
    );

    const resource = await this.prisma.lessonResource.findUnique({
      where: { id: resourceId },
      include: {
        asset: {
          select: {
            id: true,
            objectKey: true,
            bucketName: true,
            status: true,
            isDownloadable: true,
            fileName: true,
            mimeType: true,
            fileSizeBytes: true,
          },
        },
        lesson: { select: { id: true } },
      },
    });
    if (
      !resource ||
      resource.resourceType !== ResourceType.INTERNAL ||
      !resource.asset
    ) {
      const errorMessage = `Internal resource or associated asset not found for ID: ${resourceId}`;
      this.logger.warn(errorMessage);
      throw new NotFoundException(errorMessage);
    }

    const asset = resource.asset;
    const lessonId = resource.lesson.id;

    if (asset.status !== AssetStatus.READY) {
      const errorMessage = `Asset ${asset.id} for resource ${resourceId} is not ready for download (Status: ${asset.status})`;
      this.logger.warn(errorMessage);
      throw new BadRequestException('Resource file is not yet available.');
    }

    if (!asset.isDownloadable) {
      const errorMessage = `Asset ${asset.id} (Resource: ${resourceId}) is not configured for download.`;
      this.logger.warn(errorMessage);
      throw new ForbiddenException('This resource cannot be downloaded.');
    }

    if (user.role === UserRole.STUDENT) {
      const hasAccess = await this.verifyStudentLessonAccess(user.id, lessonId);
      if (!hasAccess) {
        throw new ForbiddenException(
          'You do not have access to download resources for this lesson.',
        );
      }
    } else if (user.role !== UserRole.ADMIN) {
      try {
        await this.verifyInstructorLessonAccess(user.id, lessonId);
      } catch (_error) {
        throw new ForbiddenException(
          'You do not have permission to download resources for this lesson.',
        );
      }
    }
    try {
      const cloudFrontResult = this.s3Service.generateCloudFrontSignedUrl({
        objectKey: asset.objectKey,
        fileName: asset.fileName,
        expirySeconds: this.DOWNLOAD_EXPIRY_SECONDS,
      });

      this.logger.debug(
        `CloudFront signed download URL generated for resource ${resourceId} (Asset: ${asset.id})`,
      );

      return {
        downloadUrl: cloudFrontResult.signedUrl,
        fileName: asset.fileName,
        mimeType: asset.mimeType,
        fileSizeBytes: asset.fileSizeBytes,
        expiresAt: cloudFrontResult.expiresAt,
      };
    } catch (error) {
      this.logger.error(
        `Failed to generate download URL for resource ${resourceId} (Asset ${asset.id}): ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to generate download link.',
      );
    }
  }

  public async getLessonResources(
    lessonId: string,
  ): Promise<ResourceResponse[]> {
    const resources = await this.prisma.lessonResource.findMany({
      where: {
        lessonId,
        OR: [
          { resourceType: ResourceType.EXTERNAL },
          {
            resourceType: ResourceType.INTERNAL,
            asset: { status: AssetStatus.READY },
          },
        ],
      },
      include: {
        asset: {
          select: {
            id: true,
            type: true,
            status: true,
            fileName: true,
            mimeType: true,
            fileSizeBytes: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return resources.map((resource) => {
      if (resource.resourceType === ResourceType.EXTERNAL) {
        // External resource
        const externalResourceData = {
          id: resource.id,
          title: resource.title,
          resourceType: ResourceType.EXTERNAL,
          externalUrl: resource.externalUrl,
        };

        // Create specific DTO instance
        const externalResource = new ExternalResourceResponseDto();
        Object.assign(externalResource, externalResourceData);
        return externalResource as ResourceResponse;
      }
      // Internal resource
      const contentType = resource.asset
        ? mapAssetTypeToContentType(resource.asset.type)
        : ResourceContentType.OTHER;

      const internalResourceData = {
        id: resource.id,
        title: resource.title,
        resourceType: ResourceType.INTERNAL,
        assetId: resource.assetId,
        contentType,
        fileName: resource.asset?.fileName,
        mimeType: resource.asset?.mimeType,
        fileSizeBytes: resource.asset?.fileSizeBytes,
      };

      // Create specific DTO instance
      const internalResource = new InternalResourceResponseDto();
      Object.assign(internalResource, internalResourceData);
      return internalResource as ResourceResponse;
    });
  }

  public async getLessonVideoData(
    lessonId: string,
  ): Promise<VideoPlaybackData | null> {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      select: {
        mediaAsset: {
          select: {
            id: true,
            type: true,
            status: true,
            muxPlaybackId: true,
          },
        },
      },
    });

    const asset = lesson?.mediaAsset;

    if (
      !asset ||
      asset.type !== AssetType.VIDEO ||
      asset.status !== AssetStatus.READY ||
      !asset.muxPlaybackId
    ) {
      this.logger.debug(
        `Lesson video data not available or not ready for lesson ${lessonId}`,
      );
      return null;
    }

    try {
      return await this.muxService.getVideoPlaybackData(asset.muxPlaybackId, {
        private: true,
      });
    } catch (error) {
      this.logger.error(
        `Failed to get Mux data for lesson ${lessonId} (Asset ${asset.id}): ${error.message}`,
        error.stack,
      );
      return null;
    }
  }

  /**
   * Check if lesson is available for free preview.
   * @param lessonId - Lesson ID
   * @returns true if preview is allowed
   */
  public async isLessonFreePreview(lessonId: string): Promise<boolean> {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      select: { isFreePreview: true, status: true },
    });
    if (!lesson) {
      throw new NotFoundException(`Lesson ${lessonId} not found.`);
    }
    if (lesson.status === PublishStatus.DRAFT) {
      throw new ForbiddenException('Lesson is not published');
    }
    return lesson.isFreePreview;
  }

  /**
   * Get free preview video playback data (public).
   * @param lessonId - Lesson ID
   * @returns VideoPlaybackData
   */
  public async getLessonVideoPreviewData(
    lessonId: string,
  ): Promise<VideoPlaybackData> {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      select: {
        mediaAsset: {
          select: {
            id: true,
            type: true,
            status: true,
            muxPlaybackId: true,
          },
        },
      },
    });
    const asset = lesson?.mediaAsset;
    if (
      !asset ||
      asset.type !== AssetType.VIDEO ||
      asset.status !== AssetStatus.READY ||
      !asset.muxPlaybackId
    ) {
      throw new NotFoundException('Preview asset not available');
    }
    try {
      return await this.muxService.getVideoPlaybackData(asset.muxPlaybackId, {
        private: true,
      });
    } catch (error) {
      this.logger.error(
        `Failed to get Mux preview data for lesson ${lessonId} (Asset ${asset.id}): ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to fetch preview data');
    }
  }

  public async verifyInstructorLessonAccess(
    instructorId: string,
    lessonId: string,
  ): Promise<void> {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      select: { chapter: { select: { courseId: true } } },
    });

    if (!lesson?.chapter?.courseId) {
      throw new NotFoundException(
        `Lesson ${lessonId} or its course not found.`,
      );
    }

    const courseId = lesson.chapter.courseId;

    const course = await this.prisma.course.findFirst({
      where: {
        id: courseId,
        OR: [
          { creatorId: instructorId },
          { instructors: { some: { instructorId: instructorId } } },
        ],
      },
      select: { id: true },
    });

    if (!course) {
      this.logger.warn(
        `Instructor ${instructorId} access denied for lesson ${lessonId} (Course ${courseId})`,
      );
      throw new ForbiddenException(
        "You do not have instructor access to this lesson's course.",
      );
    }
  }

  /**
   * Verify student access for lesson video, allowing free preview.
   * @param studentId - Student user ID
   * @param lessonId - Lesson ID
   * @returns true if free preview or enrolled
   */
  public async verifyStudentVideoAccess(
    studentId: string,
    lessonId: string,
  ): Promise<boolean> {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      select: {
        isFreePreview: true,
        status: true,
        chapter: { select: { courseId: true } },
      },
    });
    if (!lesson) {
      throw new NotFoundException(`Lesson ${lessonId} not found.`);
    }

    if (lesson.status === PublishStatus.DRAFT) {
      throw new ForbiddenException('You do not have access to this lesson');
    }

    if (lesson.isFreePreview) {
      return true;
    }
    const courseId = lesson.chapter.courseId;
    if (!courseId) {
      return false;
    }
    const enrollment = await this.prisma.enrollment.findFirst({
      where: {
        userId: studentId,
        courseId,
        status: EnrollmentStatus.ACTIVE,
      },
      select: { id: true },
    });
    return !!enrollment;
  }

  public async verifyStudentLessonAccess(
    studentId: string,
    lessonId: string,
  ): Promise<boolean> {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      select: { chapter: { select: { courseId: true } } },
    });

    if (!lesson?.chapter?.courseId) {
      this.logger.warn(
        `Could not find course context for lesson ${lessonId} during student access check.`,
      );
      return false;
    }

    const courseId = lesson.chapter.courseId;

    const enrollment = await this.prisma.enrollment.findFirst({
      where: {
        userId: studentId,
        courseId: courseId,
        status: EnrollmentStatus.ACTIVE,
      },
      select: { id: true },
    });

    return !!enrollment;
  }

  public async deleteLessonResource(resourceId: string): Promise<void> {
    this.logger.log(`Attempting to delete lesson resource: ${resourceId}`);

    await this.prisma.$transaction(async (prisma) => {
      const resource = await prisma.lessonResource.findUnique({
        where: { id: resourceId },
        select: { id: true, assetId: true, asset: true },
      });

      if (!resource) {
        throw new NotFoundException(
          `Resource with ID "${resourceId}" not found.`,
        );
      }

      await prisma.lessonResource.delete({
        where: { id: resourceId },
      });
      this.logger.log(`Deleted LessonResource record ${resourceId} from DB.`);

      if (resource.assetId && resource.asset) {
        const asset = resource.asset;
        this.logger.log(
          `Resource ${resourceId} is internal, proceeding to delete asset ${asset.id}.`,
        );

        if (asset.bucketName !== 'mux') {
          const deletedFromS3 = await this.s3Service.deleteObject(
            asset.bucketName,
            asset.objectKey,
          );
          if (deletedFromS3) {
            this.logger.log(
              `Deleted object ${asset.objectKey} from S3 bucket ${asset.bucketName}.`,
            );
          } else {
            this.logger.warn(
              `Failed to delete object ${asset.objectKey} from S3 bucket ${asset.bucketName}. Asset record will still be deleted.`,
            );
          }
        } else {
          // Handle Mux asset deletion if resources could ever be Mux videos
          // await this.muxService.deleteAsset(asset.muxAssetId);
          this.logger.log(
            `Asset ${asset.id} is Mux-based, skipping S3 deletion. Mux deletion logic TBD if needed for resources.`,
          );
        }

        await prisma.asset.delete({
          where: { id: asset.id },
        });
        this.logger.log(`Deleted Asset record ${asset.id} from DB.`);
      } else {
        this.logger.log(
          `Resource ${resourceId} is external or has no linked asset, no asset deletion needed.`,
        );
      }
    });

    this.logger.log(
      `Successfully deleted lesson resource ${resourceId} and associated data.`,
    );
  }
}
