import type { RawBodyRequest } from '@/core/middlewares';
import {
  BadRequestException,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiBody,
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '@thallesp/nestjs-better-auth';
import { MuxWebhookService } from './services/mux-webhook.service';

@ApiTags('mux')
@Public()
@Controller({ path: 'mux', version: '1' })
export class MuxController {
  private readonly logger = new Logger(MuxController.name);

  constructor(private readonly muxWebhookService: MuxWebhookService) {}

  /**
   * Handles Mux webhook events.
   * Processes asset creation, readiness, errors, and upload cancellation events.
   *
   * @param body Webhook payload.
   * @param signature Mux signature.
   * @returns Standard API response with success status
   */
  @Post('webhook')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Process Mux webhook event',
    description:
      'Securely processes incoming Mux webhook events for asset status tracking',
  })
  @ApiHeader({
    name: 'mux-signature',
    description: 'Mux webhook signature for request verification',
    required: true,
  })
  @ApiBody({ description: 'Webhook event payload' })
  @ApiResponse({
    status: 200,
    description: 'Webhook processed successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: {
          type: 'object',
          properties: {
            eventId: { type: 'string' },
            eventType: { type: 'string' },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid webhook payload or signature',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Invalid webhook signature',
  })
  @ApiResponse({
    status: 500,
    description: 'Error processing webhook',
  })
  async handleWebhook(
    @Req() request: RawBodyRequest,
    @Headers('mux-signature') signature: string,
  ) {
    if (!request.rawBodyBuffer) {
      throw new BadRequestException(
        'Raw body is required for webhook processing',
      );
    }

    if (!signature) {
      throw new UnauthorizedException('Missing signature header');
    }

    if (request.rawBodyBuffer.length === 0) {
      throw new BadRequestException('Empty webhook payload');
    }

    const payload = request.rawBody;

    try {
      const { eventId, eventType } =
        await this.muxWebhookService.handleWebhookEvent(
          payload,
          request.headers,
        );

      return {
        success: true,
        data: {
          eventId,
          eventType,
        },
      };
    } catch (error) {
      this.logger.error('MUX webhook processing failed', {
        error: error.message,
        signature: `${signature?.substring(0, 20)}...`,
        payloadSize: request.rawBodyBuffer.length,
      });
      throw error;
    }
  }
}
