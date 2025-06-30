import { CurrentUser, Public, Roles } from '@/core/decorators';
import {
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import type { User } from '@prisma/client';
import { AssetService } from './services/asset.service';

/**
 * Controller for asset-related endpoints.
 * Handles asset downloads and video streaming.
 */
@ApiTags('assets')
@Controller({ path: 'assets', version: '1' })
export class AssetController {
  constructor(private readonly assetService: AssetService) {}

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
}
