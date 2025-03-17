import { AppConfigService } from "@/core/config/config.service";
import { MuxService } from "@/features/mux/services/mux.service";
import { VideoPlaybackData } from "@/features/mux/types";
import { S3Service } from "@/features/s3/s3.service";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import {
  Asset,
  AssetStatus,
  AssetType,
  AssetVisibility,
  EnrollmentStatus,
  ResourceType,
  User,
  UserRole,
} from "@prisma/client";
import { ASSET_CONFIG, ERROR_MESSAGES, LOG_MESSAGES } from "../constants";
import { LessonDocumentDto, LessonVideoDto } from "../dto/lesson-content.dto";
import { LessonResourceDto } from "../dto/lesson-resource.dto";
import { AssetDownloadResult, AssetUploadResult } from "../types/asset.types";
import { AssetStatusService } from "./asset-status.service";
import { AssetValidationService } from "./asset-validation.service";

/**
 * Service responsible for lesson-related asset operations.
 * Note: The update of lesson relations (e.g. mediaAssetId) is deferred until the upload is confirmed.
 */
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
      "AWS_PRIVATE_ASSET_BUCKET",
    );
    this.DOWNLOAD_EXPIRY_SECONDS = ASSET_CONFIG.DOWNLOAD_EXPIRY_SECONDS;
    this.UPLOAD_EXPIRY_SECONDS = ASSET_CONFIG.UPLOAD_EXPIRY_SECONDS;
  }

  /**
   * Creates a lesson video asset and generates an upload URL.
   * The lesson's mediaAssetId is not updated immediately; it must be updated after upload confirmation.
   *
   * @param dto - LessonVideoDto containing asset details.
   * @returns AssetUploadResult with assetId, uploadUrl, and expiresAt.
   * @throws BadRequestException if asset validation fails.
   */
  public async createLessonVideo(
    dto: LessonVideoDto,
  ): Promise<AssetUploadResult> {
    this.logger.debug(
      LOG_MESSAGES.CREATE_ASSET.replace(
        "%s",
        `lesson video for ${dto.lessonId}`,
      ),
    );

    // Validate asset options
    const validationResult = this.assetValidationService.validateAssetOptions({
      fileName: dto.fileName,
      mimeType: dto.mimeType,
      fileSizeBytes: dto.fileSizeBytes,
      type: AssetType.VIDEO,
    });

    if (!validationResult.isValid) {
      this.logger.warn(`Validation failed: ${validationResult.message}`);
      throw new BadRequestException(validationResult.message);
    }

    const uniqueSuffix: string = Date.now().toString();

    try {
      return await this.prisma.$transaction(async (prisma) => {
        // Create asset record without updating lesson relation immediately.
        const asset = await prisma.asset.create({
          data: {
            type: AssetType.VIDEO,
            status: AssetStatus.PENDING,
            visibility: AssetVisibility.PRIVATE,
            bucketName: this.PRIVATE_BUCKET_NAME,
            objectKey: `lessons/${dto.lessonId}/content/${uniqueSuffix}-${dto.fileName}`,
            fileName: dto.fileName,
            mimeType: dto.mimeType,
            fileSizeBytes: dto.fileSizeBytes,
            altText: dto.altText,
            metadata: { ...dto.metadata, lessonId: dto.lessonId },
          },
        });

        // Use Mux for direct upload with a private (signed) playback policy.
        const uploadResult = await this.muxService.createDirectUpload(
          {
            assetId: asset.id,
            fileName: asset.fileName,
            corsOrigin: "*",
            playbackPolicy: "signed",
          },
          prisma,
        );

        this.logger.debug(
          LOG_MESSAGES.UPLOAD_URL_GENERATED.replace("%s", asset.id),
        );

        return {
          assetId: asset.id,
          uploadUrl: uploadResult.uploadUrl,
          expiresAt: uploadResult.expiresAt,
        };
      });
    } catch (error) {
      this.logger.error(
        LOG_MESSAGES.SERVICE_ERROR.replace("%s", "createLessonVideo").replace(
          "%s",
          error.message,
        ),
        error.stack,
      );
      throw new BadRequestException(
        `Failed to create lesson video: ${error.message}`,
      );
    }
  }

  /**
   * Creates a lesson document asset and generates an upload URL.
   * The lesson's mediaAssetId is not updated immediately; it must be updated after upload confirmation.
   *
   * @param dto - LessonDocumentDto containing asset details.
   * @returns AssetUploadResult with assetId, uploadUrl, and expiresAt.
   * @throws BadRequestException if asset validation fails.
   */
  public async createLessonDocument(
    dto: LessonDocumentDto,
  ): Promise<AssetUploadResult> {
    this.logger.debug(
      LOG_MESSAGES.CREATE_ASSET.replace(
        "%s",
        `lesson document for ${dto.lessonId}`,
      ),
    );

    // Validate asset options
    const validationResult = this.assetValidationService.validateAssetOptions({
      fileName: dto.fileName,
      mimeType: dto.mimeType,
      fileSizeBytes: dto.fileSizeBytes,
      type: AssetType.DOCUMENT,
    });

    if (!validationResult.isValid) {
      this.logger.warn(`Validation failed: ${validationResult.message}`);
      throw new BadRequestException(validationResult.message);
    }

    const uniqueSuffix: string = Date.now().toString();

    try {
      return await this.prisma.$transaction(async (prisma) => {
        // Create asset record without immediate lesson relation update.
        const asset = await prisma.asset.create({
          data: {
            type: AssetType.DOCUMENT,
            status: AssetStatus.PENDING,
            visibility: AssetVisibility.PRIVATE,
            bucketName: this.PRIVATE_BUCKET_NAME,
            objectKey: `lessons/${dto.lessonId}/content/${uniqueSuffix}-${dto.fileName}`,
            fileName: dto.fileName,
            mimeType: dto.mimeType,
            fileSizeBytes: dto.fileSizeBytes,
            altText: dto.altText,
            metadata: { ...dto.metadata, lessonId: dto.lessonId },
          },
        });

        // Generate S3 upload URL.
        const s3UploadResult = await this.s3Service.generateUploadUrl({
          objectKey: asset.objectKey,
          contentType: asset.mimeType,
          bucketName: this.PRIVATE_BUCKET_NAME,
          expirySeconds: this.UPLOAD_EXPIRY_SECONDS,
          contentLength: asset.fileSizeBytes,
        });

        this.logger.debug(
          LOG_MESSAGES.UPLOAD_URL_GENERATED.replace("%s", asset.id),
        );

        return {
          assetId: asset.id,
          uploadUrl: s3UploadResult.url,
          expiresAt: s3UploadResult.expiresAt,
        };
      });
    } catch (error) {
      this.logger.error(
        LOG_MESSAGES.SERVICE_ERROR.replace(
          "%s",
          "createLessonDocument",
        ).replace("%s", error.message),
        error.stack,
      );
      throw new BadRequestException(
        `Failed to create lesson document: ${error.message}`,
      );
    }
  }

  /**
   * Creates a lesson resource asset (supplementary material) and generates an upload URL.
   * Resources can be either internal (file uploads) or external (URLs).
   *
   * @param dto - LessonResourceDto containing asset details.
   * @returns AssetUploadResult with assetId, uploadUrl, and expiresAt for internal resources,
   *          or just success info for external resources.
   * @throws BadRequestException if asset validation fails.
   */
  public async createLessonResource(
    dto: LessonResourceDto,
  ): Promise<AssetUploadResult> {
    this.logger.debug(
      LOG_MESSAGES.CREATE_ASSET.replace(
        "%s",
        `lesson resource for ${dto.lessonId} (${dto.resourceType})`,
      ),
    );

    try {
      if (dto.resourceType === ResourceType.EXTERNAL) {
        return await this.createExternalLessonResource(dto);
      }
      return await this.createInternalLessonResource(dto);
    } catch (error) {
      this.logger.error(
        LOG_MESSAGES.SERVICE_ERROR.replace(
          "%s",
          "createLessonResource",
        ).replace("%s", error.message),
        error.stack,
      );
      throw new BadRequestException(
        `Failed to create lesson resource: ${error.message}`,
      );
    }
  }

  /**
   * Creates an external lesson resource (URL-based)
   *
   * @param dto - LessonResourceDto containing resource details
   * @returns AssetUploadResult with just success info (no upload needed)
   */
  private async createExternalLessonResource(
    dto: LessonResourceDto,
  ): Promise<AssetUploadResult> {
    return await this.prisma.$transaction(async (prisma) => {
      const resource = await prisma.lessonResource.create({
        data: {
          lessonId: dto.lessonId,
          title: dto.resourceTitle,
          resourceType: ResourceType.EXTERNAL,
          externalUrl: dto.externalUrl,
        },
      });

      this.logger.debug(
        `External lesson resource created for lesson ${dto.lessonId} with ID ${resource.id}`,
      );

      return {
        resourceId: resource.id,
        assetId: null,
        uploadUrl: null,
        expiresAt: null,
      };
    });
  }

  /**
   * Creates an internal lesson resource (file-based) and generates an upload URL
   *
   * @param dto - LessonResourceDto containing asset details
   * @returns AssetUploadResult with assetId, uploadUrl, and expiresAt
   */
  private async createInternalLessonResource(
    dto: LessonResourceDto,
  ): Promise<AssetUploadResult> {
    // Validate asset options for internal resources
    const validationResult = this.assetValidationService.validateAssetOptions({
      fileName: dto.fileName,
      mimeType: dto.mimeType,
      fileSizeBytes: dto.fileSizeBytes,
      type: AssetType.DOCUMENT,
    });

    if (!validationResult.isValid) {
      this.logger.warn(`Validation failed: ${validationResult.message}`);
      throw new BadRequestException(validationResult.message);
    }

    const uniqueSuffix: string = Date.now().toString();

    return await this.prisma.$transaction(async (prisma) => {
      // Create asset record for the resource.
      const asset = await prisma.asset.create({
        data: {
          type: AssetType.DOCUMENT,
          status: AssetStatus.PENDING,
          visibility: AssetVisibility.PRIVATE,
          bucketName: this.PRIVATE_BUCKET_NAME,
          objectKey: `lessons/${dto.lessonId}/resources/${uniqueSuffix}-${dto.fileName}`,
          fileName: dto.fileName,
          mimeType: dto.mimeType,
          fileSizeBytes: dto.fileSizeBytes,
          altText: dto.altText,
          metadata: { ...dto.metadata, lessonId: dto.lessonId },
        },
      });

      // Create a lesson resource record linking the lesson and the asset.
      const resource = await prisma.lessonResource.create({
        data: {
          lessonId: dto.lessonId,
          assetId: asset.id,
          title: dto.resourceTitle,
          resourceType: ResourceType.INTERNAL,
        },
      });

      // Generate S3 upload URL for the resource.
      const s3UploadResult = await this.s3Service.generateUploadUrl({
        objectKey: asset.objectKey,
        contentType: asset.mimeType,
        bucketName: this.PRIVATE_BUCKET_NAME,
        expirySeconds: this.UPLOAD_EXPIRY_SECONDS,
        contentLength: asset.fileSizeBytes,
      });

      this.logger.debug(
        LOG_MESSAGES.UPLOAD_URL_GENERATED.replace("%s", asset.id),
      );

      return {
        assetId: asset.id,
        resourceId: resource.id,
        uploadUrl: s3UploadResult.url,
        expiresAt: s3UploadResult.expiresAt,
      };
    });
  }

  /**
   * Confirms that an asset has been successfully uploaded and updates its status.
   * For video assets, this also starts MUX processing.
   * For document assets, this verifies the upload to S3.
   *
   * @param assetId - ID of the asset to confirm
   * @param user - The user confirming the upload, used for access control
   * @throws NotFoundException if the asset is not found
   * @throws BadRequestException if the asset is not in a valid state for confirmation
   * @throws ForbiddenException if the user does not have access to confirm the asset
   */
  public async confirmAssetUpload(
    assetId: string,
    user: { id: string },
  ): Promise<void> {
    this.logger.debug(`Confirming upload for asset: ${assetId}`);

    // Create ownership verification function to pass to status service
    const verifyOwnership = async (asset: Asset): Promise<void> => {
      // For lesson assets, verify that the user has instructor access to the lesson
      const metadata = (asset.metadata as Record<string, unknown>) || {};
      const lessonId = metadata.lessonId as string;

      if (!lessonId) {
        throw new BadRequestException("Missing lesson ID in asset metadata");
      }

      // Verify the user has instructor access to the lesson
      await this.verifyInstructorLessonAccess(user.id, lessonId);
    };

    // Use the centralized asset confirmation service
    await this.assetStatusService.confirmAssetUpload(assetId, verifyOwnership);
  }

  /**
   * Generates a download URL for a lesson asset or resource.
   *
   * @param assetId - The asset ID.
   * @returns AssetDownloadResult with downloadUrl, fileName, mimeType, fileSizeBytes, and expiresAt.
   * @throws NotFoundException if the asset is not found.
   * @throws ForbiddenException if the asset is not downloadable.
   */
  public async generateDownloadUrl(
    assetId: string,
    user: User,
  ): Promise<AssetDownloadResult> {
    this.logger.debug(`Generating download URL for asset: ${assetId}`);

    if (user.role === UserRole.STUDENT) {
      const hasAccess = await this.verifyStudentAssetAccess(user.id, assetId);
      if (!hasAccess) {
        throw new ForbiddenException("You do not have access to this resource");
      }
    }

    const asset = await this.prisma.asset.findUnique({
      where: { id: assetId },
    });

    if (!asset) {
      const errorMessage = ERROR_MESSAGES.ASSET_NOT_FOUND.replace(
        "%s",
        assetId,
      );
      this.logger.warn(errorMessage);
      throw new NotFoundException(errorMessage);
    }

    if (!asset.isDownloadable) {
      const errorMessage = "Asset is not downloadable";
      this.logger.warn(`${errorMessage} (assetId: ${assetId})`);
      throw new ForbiddenException(errorMessage);
    }

    try {
      const downloadResult = await this.s3Service.generateDownloadUrl({
        objectKey: asset.objectKey,
        bucketName: this.PRIVATE_BUCKET_NAME,
        fileName: asset.fileName,
        expirySeconds: this.DOWNLOAD_EXPIRY_SECONDS,
      });

      this.logger.debug(`Download URL generated for asset: ${assetId}`);

      return {
        downloadUrl: downloadResult.url,
        fileName: asset.fileName,
        mimeType: asset.mimeType,
        fileSizeBytes: asset.fileSizeBytes,
        expiresAt: downloadResult.expiresAt,
      };
    } catch (error) {
      this.logger.error(
        ERROR_MESSAGES.DOWNLOAD_URL_GENERATION_FAILED.replace("%s", assetId),
        error.stack,
      );
      throw new BadRequestException(
        `Failed to generate download URL: ${error.message}`,
      );
    }
  }

  /**
   * Retrieves lesson resource assets.
   *
   * @param lessonId - The lesson ID.
   * @returns An array of lesson resources with id, title, type, assetId.
   */
  public async getLessonResources(lessonId: string): Promise<
    Array<{
      id: string;
      title: string;
      type: AssetType;
      assetId: string;
    }>
  > {
    const resources = await this.prisma.lessonResource.findMany({
      where: { lessonId, asset: { deletedAt: null } },
      include: { asset: true },
      orderBy: { createdAt: "asc" },
    });
    return resources.map((resource) => ({
      id: resource.id,
      title: resource.title,
      type: resource.asset?.type || AssetType.DOCUMENT,
      assetId: resource.assetId,
    }));
  }

  /**
   * Retrieves lesson video streaming data.
   *
   * @param lessonId - The lesson ID.
   * @returns An object with streamingUrl, thumbnailUrl, and playbackId.
   */
  public async getLessonVideoData(
    lessonId: string,
  ): Promise<VideoPlaybackData | null> {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { mediaAsset: true },
    });
    if (!lesson?.mediaAsset || lesson.mediaAsset.type !== AssetType.VIDEO) {
      return null;
    }
    const asset = lesson.mediaAsset;
    if (asset.muxPlaybackId) {
      return await this.muxService.getVideoPlaybackData(asset.muxPlaybackId, {
        private: true,
      });
    }
    return null;
  }

  /**
   * Verifies that an instructor has access to a lesson.
   *
   * @param instructorId - The instructor's user ID.
   * @param lessonId - The lesson ID.
   * @throws ForbiddenException if access is not permitted.
   */
  public async verifyInstructorLessonAccess(
    instructorId: string,
    lessonId: string,
  ): Promise<void> {
    const course = await this.prisma.course.findFirst({
      where: {
        OR: [
          { creatorId: instructorId },
          { instructors: { some: { instructorId } } },
        ],
        chapters: {
          some: {
            lessons: {
              some: { id: lessonId },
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
   * Verifies that a student has access to a lesson.
   *
   * @param studentId - The student's user ID.
   * @param lessonId - The lesson ID.
   * @returns True if the student is enrolled and has access, false otherwise.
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
                some: { id: lessonId },
              },
            },
          },
        },
      },
    });
    return !!enrollment;
  }

  /**
   * Verifies that a student has access to a specific asset.
   *
   * @param studentId - The student's user ID.
   * @param assetId - The asset ID.
   * @returns True if the student has access, false otherwise.
   * @throws NotFoundException if the asset is not found.
   */
  public async verifyStudentAssetAccess(
    studentId: string,
    assetId: string,
  ): Promise<boolean> {
    const asset = await this.prisma.asset.findUnique({
      where: { id: assetId },
      include: {
        lessonResources: {
          include: {
            lesson: {
              include: {
                chapter: {
                  include: {
                    course: {
                      include: {
                        enrollments: {
                          where: {
                            userId: studentId,
                            status: EnrollmentStatus.ACTIVE,
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!asset) {
      throw new NotFoundException(`Asset with ID ${assetId} not found`);
    }

    const hasAccess = asset.lessonResources.some(
      (resource) => resource.lesson?.chapter?.course?.enrollments.length > 0,
    );

    return hasAccess;
  }
}
