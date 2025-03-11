import { Public } from "@/core/decorators";
import { Body, Controller, HttpCode, HttpStatus, Post } from "@nestjs/common";
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { S3UploadCallbackDto } from "./dto/upload-callback.dto";
import { S3Service } from "./s3.service";

@ApiTags("callback/s3")
@Controller({ path: "callback/s3", version: "1" })
export class S3Controller {
  constructor(private readonly s3Service: S3Service) {}

  @Public()
  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Process S3 upload callback" })
  @ApiBody({ type: S3UploadCallbackDto })
  @ApiResponse({ status: HttpStatus.OK, description: "S3 callback processed" })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid callback data",
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: "Asset not found",
  })
  public async processS3Callback(@Body() callbackDto: S3UploadCallbackDto) {
    return await this.s3Service.processCallback(callbackDto);
  }
}
