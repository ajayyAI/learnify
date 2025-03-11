/**
 * MuxWebhookController
 * Handles incoming Mux webhook events.
 */
import { Public } from "@/core/decorators";
import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
  UnauthorizedException,
} from "@nestjs/common";
import {
  ApiBody,
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { MuxWebhookDto } from "./dto/mux.dto";
import { MuxWebhookService } from "./services/mux-webhook.service";

@ApiTags("mux")
@Public()
@Controller({ path: "mux", version: "1" })
export class MuxController {
  private readonly logger: Logger = new Logger(MuxController.name);
  constructor(private readonly muxWebhookService: MuxWebhookService) {}

  /**
   * Handles Mux webhook events.
   * @param body Webhook payload.
   * @param signature Mux signature.
   */
  @Post("webhook")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Process Mux webhook event" })
  @ApiHeader({
    name: "mux-signature",
    description: "Mux webhook signature",
    required: true,
  })
  @ApiBody({ description: "Webhook event payload", type: MuxWebhookDto })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: "Invalid webhook payload",
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: "Invalid webhook signature",
  })
  @ApiResponse({
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: "Failed to process webhook",
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: "Webhook processed successfully",
  })
  public async handleWebhook(
    @Body() body: MuxWebhookDto,
    @Headers("mux-signature") signature: string,
  ) {
    if (!this.muxWebhookService.verifyWebhookSignature(body, signature)) {
      this.logger.warn("Invalid webhook signature");
      throw new UnauthorizedException("Invalid webhook signature");
    }

    await this.muxWebhookService.handleWebhookEvent(body, signature);
  }
}
