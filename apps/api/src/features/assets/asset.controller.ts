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
  LessonDocumentDto,
  LessonResourceDto,
  LessonVideoDto,
  UserAvatarDto,
} from "./dto";
import { AssetLessonService } from "./services/asset-lesson.service";
import { AssetPublicService } from "./services/asset-public.service";

@ApiTags("assets")
@Controller({ path: "assets", version: "1" })
export class AssetController {
  constructor(
    private readonly assetService: AssetPublicService,
    private readonly assetLessonService: AssetLessonService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Create a course thumbnail asset and generate an upload URL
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
    return await this.assetService.createCourseThumbnail(dto);
  }

  /**
   * Create a course promo video asset and generate an upload URL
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
    return await this.assetService.createCoursePromoVideo(dto);
  }

  /**
   * Create a user avatar asset and generate an upload URL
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

    return await this.assetService.createUserAvatar(dto);
  }

  /**
   * Get course promo video URLs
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
    return await this.assetService.getCoursePromoVideoUrls(courseId);
  }

  /**
   * Create a lesson video asset and generate an upload URL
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
   * Create a lesson document asset and generate an upload URL
   */
  @Post("document")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Create lesson document asset" })
  @ApiBody({ type: LessonDocumentDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Lesson document asset created and upload URL generated",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid input data",
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: "Unauthorized" })
  public async createLessonDocument(
    @Body() dto: LessonDocumentDto,
    @CurrentUser() user: User,
  ) {
    if (user.role === UserRole.INSTRUCTOR) {
      await this.assetLessonService.verifyInstructorLessonAccess(
        user.id,
        dto.lessonId,
      );
    }

    return await this.assetLessonService.createLessonDocument(dto);
  }

  /**
   * Create a lesson resource asset and generate an upload URL
   */
  @Post("resource")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Create lesson resource asset" })
  @ApiBody({ type: LessonResourceDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: "Lesson resource asset created and upload URL generated",
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid input data",
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: "Unauthorized" })
  public async createLessonResource(
    @Body() dto: LessonResourceDto,
    @CurrentUser() user: User,
  ) {
    // Verify instructor has access to this lesson
    if (user.role === UserRole.INSTRUCTOR) {
      await this.assetLessonService.verifyInstructorLessonAccess(
        user.id,
        dto.lessonId,
      );
    }

    return await this.assetLessonService.createLessonResource(dto);
  }

  /**
   * Generate a download URL for a lesson asset
   */
  @Get("download/:assetId")
  @Roles(UserRole.ADMIN, UserRole.STUDENT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Generate download URL for lesson asset" })
  @ApiParam({ name: "assetId", description: "Asset ID" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Download URL generated",
  })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: "Asset not found" })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: "Unauthorized" })
  public async generateDownloadUrl(
    @Param("assetId") assetId: string,
    @CurrentUser() user: User,
  ) {
    // For students, verify they have access to this lesson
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
   * Get lesson resources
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
      // Verify instructor has access to this lesson
      await this.assetLessonService.verifyInstructorLessonAccess(
        user.id,
        lessonId,
      );
    }

    return await this.assetLessonService.getLessonResources(lessonId);
  }

  /**
   * Get lesson video streaming data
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
}
