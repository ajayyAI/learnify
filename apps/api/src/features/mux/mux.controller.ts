import { Public } from "@/core/decorators";
import {
  BadRequestException,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  type RawBodyRequest,
  Req,
} from "@nestjs/common";
import {
  ApiBody,
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { Request } from "express";
import { MuxWebhookService } from "./services/mux-webhook.service";

@ApiTags("mux")
@Public()
@Controller({ path: "mux", version: "1" })
export class MuxController {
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
  @Public()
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
  @ApiBody({ description: "Webhook event payload" })
  @ApiResponse({
    status: 200,
    description: "Webhook processed successfully",
    schema: {
      type: "object",
      properties: {
        message: { type: "string", example: "Webhook processed successfully" },
        data: {
          type: "object",
          properties: {
            eventId: {
              type: "string",
              example: "3a56ac3d-33da-4366-855b-f592d898409d",
            },
            eventType: { type: "string", example: "video.asset.ready" },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: "Bad request - Invalid webhook payload",
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - Invalid webhook signature",
  })
  @ApiResponse({
    status: 500,
    description: "Internal server error - Failed to process webhook",
  })
  public async handleWebhook(@Req() request: RawBodyRequest<Request>) {
    if (!request.rawBody) {
      throw new BadRequestException(
        "Raw body is required for webhook processing",
      );
    }

    const rawBody = request.rawBody.toString();

    const { eventId, eventType } =
      await this.muxWebhookService.handleWebhookEvent(rawBody, request.headers);

    return {
      message: "Webhook processed successfully",
      data: {
        eventId,
        eventType,
      },
    };
  }
}
