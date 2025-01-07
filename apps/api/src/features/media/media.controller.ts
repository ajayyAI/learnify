import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { UserRole } from "@prisma/client";
import { Roles } from "src/core/decorators/roles.decorator";
import { AwsService } from "../aws/aws.service";
import {
  UploadRequestDto,
  UploadResponseDto,
  AssetResponseDto,
} from "./dto/media.dto";

@ApiTags("Media")
@ApiBearerAuth("access-token")
@Controller({
  path: "media",
  version: "1",
})
export class MediaController {
  constructor(
    private readonly awsService: AwsService,
  ) {}

  @Post("upload/request")
  @Roles(UserRole.INSTRUCTOR, UserRole.USER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Get pre-signed URL for file upload" })
  @ApiResponse({
    status: HttpStatus.OK,
    type: UploadResponseDto,
    description: "Upload URL generated successfully",
  })
  async getUploadUrl(
    @Body() dto: UploadRequestDto,
  ): Promise<UploadResponseDto> {
    const { url, assetId } = await this.awsService.generateS3UploadUrl({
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

  @Post("upload/:assetId/complete")
  @Roles(UserRole.INSTRUCTOR, UserRole.USER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Complete file upload" })
  @ApiResponse({
    status: HttpStatus.OK,
    type: AssetResponseDto,
    description: "Upload completed successfully",
  })
  async completeUpload(
    @Param("assetId") assetId: string,
  ): Promise<AssetResponseDto> {
    const asset = await this.awsService.verifyUpload(assetId);
    return { assetId: asset.id };
  }

  @Delete("assets/:assetId")
  @Roles(UserRole.INSTRUCTOR, UserRole.USER)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete an asset" })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: "Asset deleted successfully",
  })
  async deleteAsset(
    @Param("assetId") assetId: string,
  ): Promise<void> {
    await this.awsService.deleteAsset(assetId);
  }
}