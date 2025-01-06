import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { type User } from "@prisma/client";
import { type Request } from "express";
import { CurrentUser } from "src/core/decorators/current-user.decorator";
import { Public } from "src/core/decorators/public.decorator";
import { Roles } from "src/core/decorators/roles.decorator";
import { AwsService } from "../aws/aws.service";
import { MuxService } from "../mux/mux.service";
import { MuxTokens } from "../mux/mux.types";
import {
  AssetDetailsDto,
  CourseVideoUploadDto,
  CreateAssetResponseDto,
  CreateVideoAssetDto,
  ImageUploadUrlDto,
  PlaybackTokenDto,
} from "./dto/media.dto";
import { MediaType, generateMediaKey } from "./utils/media.utils";

@ApiTags("Media")
@ApiBearerAuth("access-token")
@Controller({
  path: "media",
  version: "1",
})
export class MediaController {
  constructor(
    private readonly awsService: AwsService,
    private readonly muxService: MuxService,
  ) {}

  @Post("image/generate-url")
  @Roles(UserRole.INSTRUCTOR, UserRole.USER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get pre-signed URL for image upload" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Pre-signed URL generated successfully",
  })
  async getImageUploadUrl(
    @Body() dto: ImageUploadUrlDto,
    @CurrentUser() user: User,
  ) {
    const key = generateMediaKey({
      type: MediaType.USER_IMAGES,
      filename: dto.fileName,
      userId: user.id,
    });

    const url = await this.awsService.generateUploadUrl({
      key,
      contentType: dto.contentType,
      expiresIn: 3600, // 1 hour
      isPublic: true,
    });

    return {
      url,
    };
  }

  @Post("course/video/upload-url")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get pre-signed URL for course video upload (preview or chapter)",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Pre-signed URL generated successfully",
  })
  async getCourseVideoUploadUrl(@Body() dto: CourseVideoUploadDto) {
    const key = generateMediaKey({
      type: dto.isCoursePreview
        ? MediaType.COURSE_PREVIEW
        : MediaType.COURSE_CHAPTER,
      filename: dto.filename,
      courseId: dto.courseId,
      chapterId: dto.chapterId,
    });

    // Generate upload URL
    return await this.awsService.generateUploadUrl({
      key,
      contentType: dto.contentType,
      expiresIn: 3600, // 1 hour
      isPublic: false, // Original videos should be private
    });
  }

  @Post("video/create-from-url")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Create video asset from URL" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Video asset created successfully",
    type: CreateAssetResponseDto,
  })
  async createVideoFromUrl(
    @Body() dto: CreateVideoAssetDto,
  ): Promise<CreateAssetResponseDto> {
    return await this.muxService.createAssetFromUrl({
      url: dto.url,
      isPublic: dto.isPublic,
    });
  }

  @Get("video/:assetId/status")
  @Roles(UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get video asset status" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Video asset status retrieved successfully",
    type: AssetDetailsDto,
  })
  async getVideoStatus(
    @Param("assetId") assetId: string,
  ): Promise<AssetDetailsDto> {
    return await this.muxService.getAssetDetails(assetId);
  }

  @Get("video/:playbackId/token/refresh")
  @Roles(UserRole.INSTRUCTOR, UserRole.USER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Refresh video playback token" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Playback token refreshed successfully",
  })
  @ApiQuery({ name: "expiresIn", required: false, type: String })
  async refreshPlaybackToken(
    @Param("playbackId") playbackId: string,
    @Query() dto: PlaybackTokenDto,
  ): Promise<MuxTokens> {
    return await this.muxService.refreshPlaybackToken(
      playbackId,
      dto.expiresIn,
    );
  }

  @Post("webhooks/mux")
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Handle Mux webhooks" })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Webhook handled successfully",
  })
  async handleMuxWebhook(
    @Req() request: Request,
    @Headers("mux-signature") signature: string,
  ) {
    await this.muxService.handleWebhook(request.body, signature);
    return { received: true };
  }
}
