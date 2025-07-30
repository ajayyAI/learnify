import { CurrentUser, Roles } from '@/core/decorators';
import {
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AssetStatus, UserRole } from '@prisma/client';
import type { User } from '@prisma/client';
import { Public } from '@thallesp/nestjs-better-auth';
import { AssetConfirmationService } from './services/asset-confirm.service';
import { AssetService } from './services/asset.service';

/**
 * Controller for asset-related endpoints.
 * Handles asset downloads and video streaming.
 */
@ApiTags('assets')
@Controller({ path: 'assets', version: '1' })
export class AssetController {
  constructor(
    private readonly assetService: AssetService,
    private readonly assetConfirmationService: AssetConfirmationService,
  ) {}

  /**
   * Generate a download URL for a lesson resource.
   */
  @Get('download/:resourceId')
  @Roles(UserRole.STUDENT, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generate download URL for lesson resource' })
  @ApiParam({ name: 'resourceId', description: 'Resource ID' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Download URL generated' })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Resource not found',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  public async generateDownloadUrl(
    @Param('resourceId') resourceId: string,
    @CurrentUser() user: User,
  ) {
    return await this.assetService.generateResourceDownloadUrl(
      resourceId,
      user,
    );
  }

  /**
   * Get lesson video streaming data.
   */
  @Get('lesson/:lessonId/video')
  @Roles(UserRole.STUDENT, UserRole.INSTRUCTOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get lesson video streaming data' })
  @ApiParam({ name: 'lessonId', description: 'Lesson ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lesson video streaming data',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Lesson not found',
  })
  public async getLessonVideoData(
    @Param('lessonId') lessonId: string,
    @CurrentUser() user: User,
  ) {
    if (user.role === UserRole.STUDENT) {
      const hasAccess = await this.assetService.verifyStudentVideoAccess(
        user.id,
        lessonId,
      );
      if (!hasAccess) {
        throw new ForbiddenException('You do not have access to this lesson');
      }
    } else if (user.role === UserRole.INSTRUCTOR) {
      await this.assetService.verifyInstructorLessonAccess(user.id, lessonId);
    }
    return await this.assetService.getLessonVideoData(lessonId);
  }

  /**
   * Get free preview video data.
   */
  @Get('lesson/:lessonId/video/preview')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get free preview video data' })
  @ApiParam({ name: 'lessonId', description: 'Lesson ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Preview video streaming data',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Lesson not found or preview not available',
  })
  public async getLessonVideoPreview(@Param('lessonId') lessonId: string) {
    const isPreview = await this.assetService.isLessonFreePreview(lessonId);
    if (!isPreview) {
      throw new NotFoundException('Preview not available');
    }
    return await this.assetService.getLessonVideoPreviewData(lessonId);
  }

  // ===============================
  // This method handles the confirmation of a successful asset upload.
  // It is intended to replace the webhook from R2 in the future.
  // ===============================
  @Post(':assetId/confirm')
  @Roles(UserRole.INSTRUCTOR, UserRole.STUDENT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Confirm successful asset upload' })
  @ApiParam({ name: 'assetId', description: 'Asset ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Asset confirmed and processed',
  })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Asset not found' })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid asset status or verification failed',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Unauthorized confirmation attempt',
  })
  async confirmAssetUpload(
    @Param('assetId') assetId: string,
    @CurrentUser() user: User,
  ) {
    await this.assetConfirmationService.confirmAssetUpload(assetId, user);

    return {
      message: 'Asset confirmed and processed successfully',
      data: {
        assetId,
        status: AssetStatus.READY,
      },
    };
  }
}
