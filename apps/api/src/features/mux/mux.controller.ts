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
   * Processes asset creation, readiness, errors, and upload cancellation events.
   *
   * @param body Webhook payload.
   * @param signature Mux signature.
   * @returns Standard API response with success status
   */
  @Post("webhook")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Process Mux webhook event",
    description:
      "Securely processes incoming Mux webhook events for asset status tracking",
  })
  @ApiHeader({
    name: "mux-signature",
    description: "Mux webhook signature for request verification",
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
    schema: {
      type: "object",
      properties: {
        message: { type: "string", example: "Webhook processed successfully" },
        data: {
          type: "object",
          properties: {
            eventType: { type: "string", example: "video.asset.ready" },
          },
        },
      },
    },
  })
  public async handleWebhook(
    @Body() body: MuxWebhookDto,
    @Headers("mux-signature") signature: string,
  ) {
    await this.muxWebhookService.handleWebhookEvent(body, signature);

    return {
      message: "Webhook processed successfully",
      data: {
        eventType: body.type,
      },
    };
  }
}
