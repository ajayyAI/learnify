import { AppConfigService } from '@/core/config/config.service';
import {
  generateCourseAssetKey,
  generateLessonAssetKey,
  generateUserAssetKey,
} from '@/core/utils/r2-object-key.util';
import { MuxService } from '@/features/mux/services/mux.service';
import { VideoPlaybackData } from '@/features/mux/types';
import { R2Service } from '@/features/r2/r2.service';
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
import { AssetDownloadResult, AssetUploadResult } from '../types/asset.types';
import { AssetValidationService } from './asset-validation.service';

/**
 * Unified Asset Service
 * Handles all asset operations including creation, validation, downloads, and streaming
 */
@Injectable()
export class AssetService {
  private readonly logger = new Logger(AssetService.name);
  private readonly PUBLIC_BUCKET_NAME: string;
  private readonly PRIVATE_BUCKET_NAME: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly r2Service: R2Service,
    private readonly muxService: MuxService,
    private readonly configService: AppConfigService,
    private readonly validationService: AssetValidationService,
  ) {
    this.PUBLIC_BUCKET_NAME = this.configService.get('R2_PUBLIC_ASSET_BUCKET');
    this.PRIVATE_BUCKET_NAME = this.configService.get(
      'R2_PRIVATE_ASSET_BUCKET',
    );
  }

  // ===========================
  // ASSET CREATION METHODS
  // ===========================

  /**
   * Create a user avatar asset
   */
  async createUserAvatar(data: {
    userId: string;
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
    altText?: string;
    metadata?: Record<string, unknown>;
  }): Promise<AssetUploadResult> {
    const validation = this.validationService.validateAssetOptions({
      fileName: data.fileName,
      mimeType: data.mimeType,
      fileSizeBytes: data.fileSizeBytes,
      type: AssetType.IMAGE,
    });

    if (!validation.isValid) {
      throw new BadRequestException(validation.message);
    }

    const objectKey = generateUserAssetKey(
      data.userId,
      'avatars',
      data.fileName,
    );

    return await this.prisma.$transaction(async (prisma) => {
      const asset = await prisma.asset.create({
        data: {
          type: AssetType.IMAGE,
          status: AssetStatus.PENDING,
          visibility: AssetVisibility.PUBLIC,
          bucketName: this.PUBLIC_BUCKET_NAME,
          objectKey,
          fileName: data.fileName,
          mimeType: data.mimeType,
          fileSizeBytes: BigInt(data.fileSizeBytes),
          altText: data.altText,
          isDownloadable: false,
          metadata: { ...data.metadata, userId: data.userId },
        },
      });

      const uploadResult = await this.r2Service.generateUploadUrl({
        objectKey: asset.objectKey,
        contentType: asset.mimeType,
        bucketName: asset.bucketName,
        expirySeconds: ASSET_CONFIG.UPLOAD_EXPIRY_SECONDS,
        contentLength: Number(asset.fileSizeBytes),
      });

      this.logger.debug(
        `Created user avatar asset ${asset.id} for user ${data.userId}`,
      );

      return {
        assetId: asset.id,
        uploadUrl: uploadResult.url,
        expiresAt: uploadResult.expiresAt,
      };
    });
  }

  /**
   * Create a course thumbnail asset
   */
  async createCourseThumbnail(data: {
    courseId: string;
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
    altText?: string;
    metadata?: Record<string, unknown>;
  }): Promise<AssetUploadResult> {
    const validation = this.validationService.validateAssetOptions({
      fileName: data.fileName,
      mimeType: data.mimeType,
      fileSizeBytes: data.fileSizeBytes,
      type: AssetType.IMAGE,
    });

    if (!validation.isValid) {
      throw new BadRequestException(validation.message);
    }

    const objectKey = generateCourseAssetKey(
      data.courseId,
      'thumbnails',
      data.fileName,
    );

    return await this.prisma.$transaction(async (prisma) => {
      const asset = await prisma.asset.create({
        data: {
          type: AssetType.IMAGE,
          status: AssetStatus.PENDING,
          visibility: AssetVisibility.PUBLIC,
          bucketName: this.PUBLIC_BUCKET_NAME,
          objectKey,
          fileName: data.fileName,
          mimeType: data.mimeType,
          fileSizeBytes: BigInt(data.fileSizeBytes),
          altText: data.altText,
          isDownloadable: false,
          metadata: { ...data.metadata, courseId: data.courseId },
        },
      });

      const uploadResult = await this.r2Service.generateUploadUrl({
        objectKey: asset.objectKey,
        contentType: asset.mimeType,
        bucketName: asset.bucketName,
        expirySeconds: ASSET_CONFIG.UPLOAD_EXPIRY_SECONDS,
        contentLength: Number(asset.fileSizeBytes),
      });

      this.logger.debug(`Created course thumbnail asset ${asset.id}`);

      return {
        assetId: asset.id,
        uploadUrl: uploadResult.url,
        expiresAt: uploadResult.expiresAt,
      };
    });
  }

  /**
   * Create a course promo video asset
   */
  async createCoursePromoVideo(data: {
    courseId: string;
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
    altText?: string;
    metadata?: Record<string, unknown>;
  }): Promise<AssetUploadResult> {
    const validation = this.validationService.validateAssetOptions({
      fileName: data.fileName,
      mimeType: data.mimeType,
      fileSizeBytes: data.fileSizeBytes,
      type: AssetType.VIDEO,
    });

    if (!validation.isValid) {
      throw new BadRequestException(validation.message);
    }

    const objectKey = generateCourseAssetKey(
      data.courseId,
      'promo-videos',
      data.fileName,
    );

    return await this.prisma.$transaction(
      async (prisma) => {
        const asset = await prisma.asset.create({
          data: {
            type: AssetType.VIDEO,
            status: AssetStatus.PENDING,
            visibility: AssetVisibility.PUBLIC,
            bucketName: 'mux',
            objectKey,
            fileName: data.fileName,
            mimeType: data.mimeType,
            fileSizeBytes: BigInt(data.fileSizeBytes),
            altText: data.altText,
            isDownloadable: false,
            metadata: { ...data.metadata, courseId: data.courseId },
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
            playbackPolicy: 'public',
          },
          prisma,
        );

        this.logger.debug(`Created course promo video asset ${asset.id}`);

        return {
          assetId: asset.id,
          uploadUrl: uploadResult.uploadUrl,
          expiresAt: uploadResult.expiresAt,
        };
      },
      {
        maxWait: 15000, // 15 seconds max wait for DB connection
        timeout: 30000, // 30 seconds timeout for external API calls
      },
    );
  }

  /**
   * Create a lesson video asset
   */
  async createLessonVideo(data: {
    lessonId: string;
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
    altText?: string;
    metadata?: Record<string, unknown>;
  }): Promise<AssetUploadResult> {
    const validation = this.validationService.validateAssetOptions({
      fileName: data.fileName,
      mimeType: data.mimeType,
      fileSizeBytes: data.fileSizeBytes,
      type: AssetType.VIDEO,
    });

    if (!validation.isValid) {
      throw new BadRequestException(validation.message);
    }

    const objectKey = generateLessonAssetKey(
      data.lessonId,
      'videos',
      data.fileName,
    );

    return await this.prisma.$transaction(
      async (prisma) => {
        const asset = await prisma.asset.create({
          data: {
            type: AssetType.VIDEO,
            status: AssetStatus.PENDING,
            visibility: AssetVisibility.PRIVATE,
            bucketName: 'mux',
            objectKey,
            fileName: data.fileName,
            mimeType: data.mimeType,
            fileSizeBytes: BigInt(data.fileSizeBytes),
            altText: data.altText,
            isDownloadable: false,
            metadata: { ...data.metadata, lessonId: data.lessonId },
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
          where: { id: data.lessonId },
          data: { mediaAssetId: asset.id },
        });

        this.logger.debug(`Created lesson video asset ${asset.id}`);

        return {
          assetId: asset.id,
          uploadUrl: uploadResult.uploadUrl,
          expiresAt: uploadResult.expiresAt,
        };
      },
      {
        maxWait: 15000, // 15 seconds max wait for DB connection
        timeout: 30000, // 30 seconds timeout for external API calls
      },
    );
  }

  /**
   * Create a lesson resource (internal file)
   */
  async createLessonResource(data: {
    lessonId: string;
    resourceTitle: string;
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
    altText?: string;
    metadata?: Record<string, unknown>;
  }): Promise<AssetUploadResult> {
    const assetType = this.getAssetTypeFromMimeType(data.mimeType);

    const validation = this.validationService.validateAssetOptions({
      fileName: data.fileName,
      mimeType: data.mimeType,
      fileSizeBytes: data.fileSizeBytes,
      type: assetType,
    });

    if (!validation.isValid) {
      throw new BadRequestException(validation.message);
    }

    const objectKey = generateLessonAssetKey(
      data.lessonId,
      'resources',
      data.fileName,
    );

    return await this.prisma.$transaction(
      async (prisma) => {
        const asset = await prisma.asset.create({
          data: {
            type: assetType,
            status: AssetStatus.PENDING,
            visibility: AssetVisibility.PRIVATE,
            bucketName: this.PRIVATE_BUCKET_NAME,
            objectKey,
            fileName: data.fileName,
            mimeType: data.mimeType,
            fileSizeBytes: BigInt(data.fileSizeBytes),
            altText: data.altText,
            isDownloadable: true,
            metadata: { ...data.metadata, lessonId: data.lessonId },
          },
        });

        const resource = await prisma.lessonResource.create({
          data: {
            lessonId: data.lessonId,
            assetId: asset.id,
            title: data.resourceTitle,
            resourceType: ResourceType.INTERNAL,
          },
        });

        const uploadResult = await this.r2Service.generateUploadUrl({
          objectKey: asset.objectKey,
          contentType: asset.mimeType,
          bucketName: this.PRIVATE_BUCKET_NAME,
          expirySeconds: ASSET_CONFIG.UPLOAD_EXPIRY_SECONDS,
          contentLength: Number(asset.fileSizeBytes),
        });

        this.logger.debug(
          `Created lesson resource ${resource.id} with asset ${asset.id}`,
        );

        return {
          assetId: asset.id,
          resourceId: resource.id,
          uploadUrl: uploadResult.url,
          expiresAt: uploadResult.expiresAt,
        };
      },
      {
        maxWait: 10000, // 10 seconds max wait for DB connection
        timeout: 20000, // 20 seconds timeout for R2 operations
      },
    );
  }

  /**
   * Create an external lesson resource (URL-based)
   */
  async createExternalLessonResource(data: {
    lessonId: string;
    resourceTitle: string;
    externalUrl: string;
  }): Promise<AssetUploadResult> {
    const resource = await this.prisma.lessonResource.create({
      data: {
        lessonId: data.lessonId,
        title: data.resourceTitle,
        resourceType: ResourceType.EXTERNAL,
        externalUrl: data.externalUrl,
      },
    });

    this.logger.debug(`Created external lesson resource ${resource.id}`);

    return {
      assetId: null,
      resourceId: resource.id,
      uploadUrl: data.externalUrl,
      expiresAt: null,
    };
  }

  // ===========================
  // DOWNLOAD & STREAMING METHODS
  // ===========================

  /**
   * Generate download URL for a lesson resource
   */
  async generateResourceDownloadUrl(
    resourceId: string,
    user: User,
  ): Promise<AssetDownloadResult> {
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
      throw new NotFoundException('Resource not found');
    }

    const asset = resource.asset;
    const lessonId = resource.lesson.id;

    if (asset.status !== AssetStatus.READY) {
      throw new BadRequestException('Resource file is not yet available');
    }

    if (!asset.isDownloadable) {
      throw new ForbiddenException('This resource cannot be downloaded');
    }

    // Verify access permissions
    if (user.role === UserRole.STUDENT) {
      const hasAccess = await this.verifyStudentLessonAccess(user.id, lessonId);
      if (!hasAccess) {
        throw new ForbiddenException('You do not have access to this lesson');
      }
    } else if (user.role === UserRole.INSTRUCTOR) {
      await this.verifyInstructorLessonAccess(user.id, lessonId);
    }

    try {
      const downloadUrl = await this.r2Service.generateDownloadUrl({
        objectKey: asset.objectKey,
        bucketName: asset.bucketName,
        fileName: asset.fileName,
        expirySeconds: ASSET_CONFIG.DOWNLOAD_EXPIRY_SECONDS,
      });

      return {
        downloadUrl,
        fileName: asset.fileName,
        mimeType: asset.mimeType,
        fileSizeBytes: Number(asset.fileSizeBytes),
        expiresAt: new Date(
          Date.now() + ASSET_CONFIG.DOWNLOAD_EXPIRY_SECONDS * 1000,
        ),
        requiresAuth: false, // Presigned URLs handle auth
      };
    } catch (error) {
      this.logger.error(
        `Failed to generate download URL for resource ${resourceId}: ${error.message}`,
      );
      throw new InternalServerErrorException(
        'Failed to generate download link',
      );
    }
  }

  /**
   * Get lesson video streaming data
   */
  async getLessonVideoData(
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
      return null;
    }

    try {
      return await this.muxService.getVideoPlaybackData(asset.muxPlaybackId, {
        private: true,
      });
    } catch (error) {
      this.logger.error(
        `Failed to get video data for lesson ${lessonId}: ${error.message}`,
      );
      return null;
    }
  }

  /**
   * Get lesson preview video data (public)
   */
  async getLessonVideoPreviewData(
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
        `Failed to get preview data for lesson ${lessonId}: ${error.message}`,
      );
      throw new InternalServerErrorException('Failed to fetch preview data');
    }
  }

  // ===========================
  // ACCESS VERIFICATION METHODS
  // ===========================

  /**
   * Check if lesson is available for free preview
   */
  async isLessonFreePreview(lessonId: string): Promise<boolean> {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      select: { isFreePreview: true, status: true },
    });

    if (!lesson) {
      throw new NotFoundException(`Lesson ${lessonId} not found`);
    }

    if (lesson.status === PublishStatus.DRAFT) {
      throw new ForbiddenException('Lesson is not published');
    }

    return lesson.isFreePreview;
  }

  /**
   * Verify student access for lesson video
   */
  async verifyStudentVideoAccess(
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
      throw new NotFoundException(`Lesson ${lessonId} not found`);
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
    });

    return !!enrollment;
  }

  /**
   * Verify student access for lesson resources
   */
  async verifyStudentLessonAccess(
    studentId: string,
    lessonId: string,
  ): Promise<boolean> {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      select: { chapter: { select: { courseId: true } } },
    });

    if (!lesson?.chapter?.courseId) {
      return false;
    }

    const enrollment = await this.prisma.enrollment.findFirst({
      where: {
        userId: studentId,
        courseId: lesson.chapter.courseId,
        status: EnrollmentStatus.ACTIVE,
      },
    });

    return !!enrollment;
  }

  /**
   * Verify instructor access to lesson
   */
  async verifyInstructorLessonAccess(
    instructorId: string,
    lessonId: string,
  ): Promise<void> {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      select: { chapter: { select: { courseId: true } } },
    });

    if (!lesson?.chapter?.courseId) {
      throw new NotFoundException(`Lesson ${lessonId} not found`);
    }

    const course = await this.prisma.course.findFirst({
      where: {
        id: lesson.chapter.courseId,
        OR: [
          { creatorId: instructorId },
          { instructors: { some: { instructorId } } },
        ],
      },
    });

    if (!course) {
      throw new ForbiddenException('You do not have access to this lesson');
    }
  }

  // ===========================
  // UTILITY METHODS
  // ===========================

  /**
   * Delete an asset
   */
  async deleteAsset(assetId: string): Promise<void> {
    await this.prisma.asset.delete({
      where: { id: assetId },
    });
  }

  /**
   * Delete a lesson resource
   */
  async deleteLessonResource(resourceId: string): Promise<void> {
    await this.prisma.$transaction(async (prisma) => {
      const resource = await prisma.lessonResource.findUnique({
        where: { id: resourceId },
        select: { id: true, assetId: true, asset: true },
      });

      if (!resource) {
        throw new NotFoundException(`Resource ${resourceId} not found`);
      }

      await prisma.lessonResource.delete({
        where: { id: resourceId },
      });

      if (resource.assetId && resource.asset) {
        const asset = resource.asset;

        if (asset.bucketName !== 'mux') {
          await this.r2Service.deleteObject(asset.bucketName, asset.objectKey);
        }

        await prisma.asset.delete({
          where: { id: asset.id },
        });
      }
    });
  }

  /**
   * Get asset type from MIME type
   */
  private getAssetTypeFromMimeType(mimeType: string): AssetType {
    if (mimeType.startsWith('image/')) return AssetType.IMAGE;
    if (mimeType.startsWith('video/')) return AssetType.VIDEO;
    if (mimeType.startsWith('audio/')) return AssetType.AUDIO;
    if (
      mimeType.includes('pdf') ||
      mimeType.includes('document') ||
      mimeType.includes('text')
    ) {
      return AssetType.DOCUMENT;
    }
    return AssetType.OTHER;
  }
}
