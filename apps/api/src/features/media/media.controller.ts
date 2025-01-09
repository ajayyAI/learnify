import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiParam,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Roles } from 'src/core/decorators/roles.decorator';
import {
  UploadRequestDto,
  UploadResponseDto,
  AssetResponseDto,
  AssetUrlResponseDto,
} from './dto/media.dto';
import { MediaService } from './media.service';

@ApiTags('Media')
@ApiBearerAuth('access-token')
@Controller({
  path: 'media',
  version: '1',
})
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('upload/request')
  @Roles(UserRole.INSTRUCTOR, UserRole.USER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get pre-signed URL for file upload' })
  @ApiResponse({
    status: HttpStatus.OK,
    type: UploadResponseDto,
    description: 'Upload URL generated successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid request parameters',
  })
  async getUploadUrl(@Body() dto: UploadRequestDto): Promise<UploadResponseDto> {
      const { url, assetId } = await this.mediaService.generateUploadUrl({
        contentType: dto.contentType,
        fileSize: dto.fileSize,
        fileType: dto.type,
        fileName: dto.filename,
        metadata: {
          purpose: dto.purpose,
        },
      });
      return { url, assetId };
  }

  @Post('upload/:assetId/complete')
  @Roles(UserRole.INSTRUCTOR, UserRole.USER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Complete file upload' })
  @ApiParam({
    name: 'assetId',
    type: String,
    description: 'Asset ID',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    type: AssetResponseDto,
    description: 'Upload completed successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Asset not found',
  })
  async completeUpload(
    @Param('assetId') assetId: string,
  ): Promise<AssetResponseDto> {
      const asset = await this.mediaService.verifyUpload(assetId);
      return { assetId: asset.id };
  }

  @Get(':assetId/url')
  @Roles(UserRole.INSTRUCTOR, UserRole.USER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get signed URL for asset access' })
  @ApiParam({
    name: 'assetId',
    type: String,
    description: 'Asset ID',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    type: AssetUrlResponseDto,
    description: 'Asset URL generated successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Asset not found',
  })
  async getAssetUrl(
    @Param('assetId') assetId: string,
  ): Promise<AssetUrlResponseDto> {
      const url = await this.mediaService.getAssetUrl(assetId);
      return { url };
  }

  @Delete('assets/:assetId')
  @Roles(UserRole.INSTRUCTOR, UserRole.USER)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an asset' })
  @ApiParam({
    name: 'assetId',
    type: String,
    description: 'Asset ID',
  })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Asset deleted successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Asset not found',
  })
  async deleteAsset(
    @Param('assetId') assetId: string,
  ): Promise<void> {
      await this.mediaService.deleteAsset(assetId);
  }
}