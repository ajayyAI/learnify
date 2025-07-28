import { AdminOnly } from '@/core/decorators';
import { AssetService } from '@/features/assets/services/asset.service';
import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  CoursePromoVideoDto,
  CourseThumbnailDto,
  LessonResourceDto,
  LessonVideoDto,
} from '../../assets/dto';

/**
 * Admin controller for asset-related endpoints.
 * Provides admin-only endpoints for creating and managing assets.
 */
@ApiTags('Admin - Assets')
@AdminOnly()
@Controller({ path: 'admin/assets', version: '1' })
export class AssetAdminController {
  constructor(private readonly assetService: AssetService) {}

  /**
   * Create a course thumbnail asset and generate an upload URL.
   */
  @Post('course/thumbnail')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create course thumbnail asset (Admin only)' })
  @ApiBody({ type: CourseThumbnailDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Thumbnail asset created and upload URL generated',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  public async createCourseThumbnail(@Body() dto: CourseThumbnailDto) {
    return await this.assetService.createCourseThumbnail({
      courseId: dto.courseId,
      fileName: dto.fileName,
      mimeType: dto.mimeType,
      fileSizeBytes: dto.fileSizeBytes,
      altText: dto.altText,
      metadata: dto.metadata,
    });
  }

  /**
   * Create a course promo video asset and generate an upload URL.
   */
  @Post('course/promo-video')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create course promo video asset (Admin only)' })
  @ApiBody({ type: CoursePromoVideoDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Promo video asset created and upload URL generated',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  public async createCoursePromoVideo(@Body() dto: CoursePromoVideoDto) {
    return await this.assetService.createCoursePromoVideo({
      courseId: dto.courseId,
      fileName: dto.fileName,
      mimeType: dto.mimeType,
      fileSizeBytes: dto.fileSizeBytes,
      altText: dto.altText,
      metadata: dto.metadata,
    });
  }

  /**
   * Create a lesson video asset and generate an upload URL.
   */
  @Post('video')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create lesson video asset (Admin only)' })
  @ApiBody({ type: LessonVideoDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Lesson video asset created and upload URL generated',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  public async createLessonVideo(@Body() dto: LessonVideoDto) {
    return await this.assetService.createLessonVideo({
      lessonId: dto.lessonId,
      fileName: dto.fileName,
      mimeType: dto.mimeType,
      fileSizeBytes: dto.fileSizeBytes,
      altText: dto.altText,
      metadata: dto.metadata,
    });
  }

  /**
   * Create a lesson resource (file or URL)
   */
  @Post('lesson/resource')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a lesson resource (Admin only)' })
  @ApiBody({ type: LessonResourceDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Lesson resource created successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data',
  })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized' })
  public async createLessonResource(@Body() dto: LessonResourceDto) {
    if (dto.resourceType === 'EXTERNAL') {
      return await this.assetService.createExternalLessonResource({
        lessonId: dto.lessonId,
        resourceTitle: dto.resourceTitle,
        externalUrl: dto.externalUrl,
      });
    }

    return await this.assetService.createLessonResource({
      lessonId: dto.lessonId,
      resourceTitle: dto.resourceTitle,
      fileName: dto.fileName,
      mimeType: dto.mimeType,
      fileSizeBytes: dto.fileSizeBytes,
      altText: dto.altText,
      metadata: dto.metadata,
    });
  }

  /**
   * Delete a lesson resource.
   */
  @Delete('lesson/resource/:resourceId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a lesson resource (Admin only)' })
  @ApiParam({ name: 'resourceId', description: 'ID of the resource to delete' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Resource deleted successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Resource not found',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'User does not have permission',
  })
  public async deleteLessonResource(
    @Param('resourceId') resourceId: string,
  ): Promise<void> {
    await this.assetService.deleteLessonResource(resourceId);
  }

  /**
   * Delete an asset.
   */
  @Delete(':assetId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an asset (Admin only)' })
  @ApiParam({ name: 'assetId', description: 'ID of the asset to delete' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Asset deleted successfully',
  })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Asset not found' })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'User does not have permission',
  })
  public async deleteAsset(@Param('assetId') assetId: string): Promise<void> {
    await this.assetService.deleteAsset(assetId);
  }
}
