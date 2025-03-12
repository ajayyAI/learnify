import { CurrentUser, Roles } from "@/core/decorators";
import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
} from "@nestjs/common";
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { EnrollmentStatus, UserRole } from "@prisma/client";
import type { User } from "@prisma/client";
import {
  CoursePromoVideoDto,
  CourseThumbnailDto,
  LessonResourceDto,
  LessonVideoDto,
  UserAvatarDto,
} from "./dto";
import { AssetLessonService } from "./services/asset-lesson.service";
import { AssetPublicService } from "./services/asset-public.service";

/**
 * Controller for asset-related endpoints.
 * Provides endpoints for creating assets and generating URLs.
 */
@ApiTags("assets")
@Controller({ path: "assets", version: "1" })
export class AssetController {
  constructor(
    private readonly assetPublicService: AssetPublicService,
    private readonly assetLessonService: AssetLessonService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Create a course thumbnail asset and generate an upload URL.
   *
   * @param dto - CourseThumbnailDto containing asset details.
   * @returns AssetUploadResult.
   */
  @Post("course/thumbnail")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Create course thumbnail asset" })
  @ApiBody({ type: CourseThumbnailDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Thumbnail asset created and upload URL generated",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid input data",
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: "Unauthorized" })
  public async createCourseThumbnail(@Body() dto: CourseThumbnailDto) {
    return await this.assetPublicService.createCourseThumbnail(dto);
  }

  /**
   * Create a course promo video asset and generate an upload URL.
   *
   * @param dto - CoursePromoVideoDto containing asset details.
   * @returns AssetUploadResult.
   */
  @Post("course/promo-video")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Create course promo video asset" })
  @ApiBody({ type: CoursePromoVideoDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Promo video asset created and upload URL generated",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid input data",
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: "Unauthorized" })
  public async createCoursePromoVideo(@Body() dto: CoursePromoVideoDto) {
    return await this.assetPublicService.createCoursePromoVideo(dto);
  }

  /**
   * Create a user avatar asset and generate an upload URL.
   * User profile update occurs after upload confirmation.
   *
   * @param dto - UserAvatarDto containing asset details.
   * @param user - Current authenticated user.
   * @returns AssetUploadResult.
   */
  @Post("user/avatar")
  @Roles(UserRole.ADMIN, UserRole.STUDENT)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Create user avatar asset" })
  @ApiBody({ type: UserAvatarDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Avatar asset created and upload URL generated",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid input data",
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: "Unauthorized" })
  public async createUserAvatar(
    @Body() dto: UserAvatarDto,
    @CurrentUser() user: User,
  ) {
    if (user.role !== UserRole.ADMIN && dto.userId !== user.id) {
      throw new NotFoundException("User not found");
    }
    return await this.assetPublicService.createUserAvatar(dto);
  }

  /**
   * Get course promo video URLs.
   *
   * @param courseId - The course ID.
   * @returns An object containing playbackUrl and thumbnailUrl.
   */
  @Get("course/:courseId/promo-video-urls")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get course promo video URLs" })
  @ApiParam({ name: "courseId", description: "Course ID" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Course promo video URLs",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Course not found",
  })
  public async getCoursePromoVideoUrls(@Param("courseId") courseId: string) {
    return await this.assetPublicService.getCoursePromoVideoUrls(courseId);
  }

  /**
   * Create a lesson video asset and generate an upload URL.
   *
   * @param dto - LessonVideoDto containing asset details.
   * @param user - Current authenticated user.
   * @returns AssetUploadResult.
   */
  @Post("video")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Create lesson video asset" })
  @ApiBody({ type: LessonVideoDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Lesson video asset created and upload URL generated",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid input data",
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: "Unauthorized" })
  public async createLessonVideo(
    @Body() dto: LessonVideoDto,
    @CurrentUser() user: User,
  ) {
    if (user.role === UserRole.INSTRUCTOR) {
      await this.assetLessonService.verifyInstructorLessonAccess(
        user.id,
        dto.lessonId,
      );
    }
    return await this.assetLessonService.createLessonVideo(dto);
  }

  /**
   * Creates a lesson resource (supplementary material) asset
   * Supports both internal (file uploads) and external (URL-based) resources
   */
  @Post("lesson/resource")
  @ApiOperation({ summary: "Create a lesson resource (file or URL)" })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description:
      "Lesson resource created successfully (upload URL provided for internal resources)",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid input data",
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: "Unauthorized" })
  async lessonResource(
    @Body() dto: LessonResourceDto,
    @CurrentUser() user: { id: string },
  ) {
    await this.assetLessonService.verifyInstructorLessonAccess(
      user.id,
      dto.lessonId,
    );
    return await this.assetLessonService.createLessonResource(dto);
  }

  /**
   * Generate a download URL for a lesson asset.
   *
   * @param assetId - The asset ID.
   * @param user - Current authenticated user.
   * @returns AssetDownloadResult.
   */
  @Get("download/:assetId")
  @Roles(UserRole.ADMIN, UserRole.STUDENT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Generate download URL for lesson asset" })
  @ApiParam({ name: "assetId", description: "Asset ID" })
  @ApiResponse({ status: HttpStatus.OK, description: "Download URL generated" })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: "Asset not found" })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: "Unauthorized" })
  public async generateDownloadUrl(
    @Param("assetId") assetId: string,
    @CurrentUser() user: User,
  ) {
    if (user.role === UserRole.STUDENT) {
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
                              userId: user.id,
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
      if (!hasAccess) {
        throw new ForbiddenException("You do not have access to this resource");
      }
    }
    return await this.assetLessonService.generateDownloadUrl(assetId);
  }

  /**
   * Get lesson resources.
   *
   * @param lessonId - The lesson ID.
   * @param user - Current authenticated user.
   * @returns List of lesson resources.
   */
  @Get("lesson/:lessonId/resources")
  @Roles(UserRole.ADMIN, UserRole.STUDENT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get lesson resources" })
  @ApiParam({ name: "lessonId", description: "Lesson ID" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "List of lesson resources",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Lesson not found",
  })
  public async getLessonResources(
    @Param("lessonId", ParseUUIDPipe) lessonId: string,
    @CurrentUser() user: User,
  ) {
    if (user.role === UserRole.STUDENT) {
      const hasAccess = await this.assetLessonService.verifyStudentLessonAccess(
        user.id,
        lessonId,
      );
      if (!hasAccess) {
        throw new ForbiddenException("You do not have access to this lesson");
      }
    } else if (user.role === UserRole.INSTRUCTOR) {
      await this.assetLessonService.verifyInstructorLessonAccess(
        user.id,
        lessonId,
      );
    }
    return await this.assetLessonService.getLessonResources(lessonId);
  }

  /**
   * Get lesson video streaming data.
   *
   * @param lessonId - The lesson ID.
   * @param user - Current authenticated user.
   * @returns An object containing streamingUrl, thumbnailUrl, and playbackId.
   */
  @Get("lesson/:lessonId/video")
  @Roles(UserRole.ADMIN, UserRole.STUDENT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get lesson video streaming data" })
  @ApiParam({ name: "lessonId", description: "Lesson ID" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Lesson video streaming data",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Lesson not found",
  })
  public async getLessonVideoData(
    @Param("lessonId", ParseUUIDPipe) lessonId: string,
    @CurrentUser() user: User,
  ) {
    if (user.role === UserRole.STUDENT) {
      const hasAccess = await this.assetLessonService.verifyStudentLessonAccess(
        user.id,
        lessonId,
      );
      if (!hasAccess) {
        throw new ForbiddenException("You do not have access to this lesson");
      }
    } else if (user.role === UserRole.INSTRUCTOR) {
      await this.assetLessonService.verifyInstructorLessonAccess(
        user.id,
        lessonId,
      );
    }
    return await this.assetLessonService.getLessonVideoData(lessonId);
  }

  @Post(":assetId/confirm")
  @Roles(UserRole.ADMIN, UserRole.INSTRUCTOR, UserRole.STUDENT)
  @ApiOperation({
    summary: "Confirm successful asset upload",
    description:
      "Manually confirms that an asset has been successfully uploaded to S3 and updates its status",
  })
  @ApiResponse({
    status: 200,
    description: "Asset confirmed and processed",
    schema: {
      type: "object",
      properties: {
        message: {
          type: "string",
          example: "Asset confirmed and processed successfully",
        },
        data: {
          type: "object",
          properties: {
            assetId: { type: "string", format: "uuid" },
            status: { type: "string", example: "READY" },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: "Invalid asset status or verification failed",
  })
  @ApiResponse({
    status: 403,
    description: "Unauthorized confirmation attempt",
  })
  @ApiResponse({ status: 404, description: "Asset not found" })
  async confirmAssetUpload(
    @Param("assetId", ParseUUIDPipe) assetId: string,
    @CurrentUser() user: User,
  ) {
    await this.assetPublicService.confirmAssetUpload(assetId, user);

    return {
      message: "Asset confirmed and processed successfully",
      data: {
        assetId,
        status: "READY",
      },
    };
  }

  @Post("lesson/:assetId/confirm")
  @ApiOperation({
    summary: "Confirm a lesson asset upload",
    description:
      "Confirms that a lesson asset has been uploaded and updates its status. For video assets, this also starts MUX processing.",
  })
  @ApiParam({
    name: "assetId",
    description: "ID of the asset to confirm",
    example: "clq2wjxxx0000aabbccddeeff",
  })
  @ApiResponse({
    status: 200,
    schema: {
      type: "object",
      properties: {
        message: {
          type: "string",
          example: "Asset confirmed and processed successfully",
        },
        data: {
          type: "object",
          properties: {
            assetId: {
              type: "string",
              example: "clq2wjxxx0000aabbccddeeff",
            },
          },
        },
      },
    },
    description: "The asset was confirmed successfully",
  })
  @ApiResponse({ status: 404, description: "Asset not found" })
  @ApiResponse({
    status: 400,
    description: "Asset is not in a valid state for confirmation",
  })
  @ApiResponse({
    status: 403,
    description: "User does not have permission to confirm this asset",
  })
  public async confirmLessonAssetUpload(
    @Param("assetId") assetId: string,
    @CurrentUser() user: User,
  ): Promise<{
    message: string;
    data: { assetId: string };
  }> {
    await this.assetLessonService.confirmAssetUpload(assetId, user);

    return {
      message: "Asset confirmed and processed successfully",
      data: {
        assetId,
      },
    };
  }
}
