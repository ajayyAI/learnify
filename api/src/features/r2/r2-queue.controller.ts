import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { AppConfigService } from '@/core/config/config.service';
import { getErrorMessage, getErrorStack } from '@/core/utils';
import { AssetStatusService } from '@/features/assets/services/asset-status.service';
import { WebhookEventService } from '@/features/webhook-event/webhook-event.service';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  Logger,
  Post,
  UnauthorizedException,
  UsePipes,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AssetStatus, WebhookProcessingStatus } from '@prisma/client';
import { Public } from '@thallesp/nestjs-better-auth';
import { ZodValidationPipe } from 'nestjs-zod';
import { R2QueueBatchDto } from './dto/r2-queue.dto';
import { R2Service } from './r2.service';
import { R2EventRecord, R2ProcessingResult } from './types/r2.types';

/**
 * R2QueueController handles R2 event notifications from Cloudflare Queues.
 * Processes uploads/deletes and updates asset status accordingly.
 */
@ApiTags('r2')
@Controller({ path: 'r2/queue', version: '1' })
export class R2QueueController {
  private readonly logger = new Logger(R2QueueController.name);
  private readonly queueSecret: string;

  // Regex constants moved to top level for performance
  private static readonly PARAM_NAME_REGEX = /^[a-zA-Z0-9_-]+$/;
  private static readonly HMAC_SIGNATURE_REGEX = /^[0-9a-fA-F]{32,128}$/;

  constructor(
    private readonly prisma: PrismaService,
    private readonly assetStatusService: AssetStatusService,
    private readonly r2Service: R2Service,
    private readonly configService: AppConfigService,
    private readonly webhookEventService: WebhookEventService,
  ) {
    this.queueSecret = this.configService.get('R2_QUEUE_WEBHOOK_SECRET');
  }

  /**
   * Process R2 event notifications from Cloudflare Queue
   */
  @Public()
  @Post()
  @UsePipes(new ZodValidationPipe())
  @ApiOperation({
    summary: 'Process R2 queue events',
    description: 'Processes R2 object lifecycle events from Cloudflare Queue',
  })
  @ApiBody({
    type: R2QueueBatchDto,
    description: 'Batch of R2 queue messages to process',
  })
  @ApiResponse({
    status: 200,
    description: 'Queue batch processed successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        processed: { type: 'number' },
        failed: { type: 'number' },
        processingTimeMs: { type: 'number' },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request payload or malformed messages',
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid or missing webhook signature',
  })
  @ApiResponse({
    status: 413,
    description: 'Payload too large',
  })
  async processR2QueueEvents(
    @Body() payload: R2QueueBatchDto,
    @Headers() headers: Record<string, string>,
  ) {
    const startTime = Date.now();

    try {
      this.validateSecurityHeaders(headers);

      const signature =
        headers['webhook-signature'] ||
        headers['cf-webhook-auth'] ||
        headers['cf-webhook-signature'];

      if (this.queueSecret && signature) {
        this.verifyQueueSignature(JSON.stringify(payload), signature);
      }

      const payloadSize = JSON.stringify(payload).length;
      const MAX_PAYLOAD_SIZE = 1024 * 1024; // 1MB limit
      if (payloadSize > MAX_PAYLOAD_SIZE) {
        throw new BadRequestException(
          `Payload too large: ${payloadSize} bytes`,
        );
      }

      const { messages } = payload;
      const workerId = headers['cf-worker-id'] || 'unknown';

      this.logger.log(
        `Processing ${messages.length} R2 queue messages from worker ${workerId}`,
        {
          messageCount: messages.length,
          workerId,
          payloadSize,
        },
      );

      const results = await Promise.allSettled(
        messages.map(async (message) => {
          const eventRecord = message.body as R2EventRecord;
          const eventId = this.buildDeterministicEventId(eventRecord);

          try {
            const webhookEvent =
              await this.webhookEventService.createOrGetEvent(
                eventId,
                eventRecord.action,
                eventRecord,
              );

            let result: R2ProcessingResult;

            if (this.isObjectCreatedEvent(eventRecord.action)) {
              result = await this.handleObjectCreated(
                eventRecord,
                webhookEvent.id,
              );
            } else if (
              ['DeleteObject', 'LifecycleDeletion'].includes(eventRecord.action)
            ) {
              result = await this.handleObjectDeleted(
                eventRecord,
                webhookEvent.id,
              );
            } else {
              this.logger.warn(
                `Unhandled R2 event type: ${eventRecord.action}`,
                { eventId, action: eventRecord.action },
              );

              await this.webhookEventService.updateEventStatus(
                webhookEvent.id,
                WebhookProcessingStatus.PROCESSED,
                'Unhandled event type',
              );

              result = { success: false, message: 'Unhandled event type' };
            }

            if (result.success) {
              await this.webhookEventService.updateEventStatus(
                webhookEvent.id,
                WebhookProcessingStatus.PROCESSED,
              );
            } else {
              await this.webhookEventService.updateEventStatus(
                webhookEvent.id,
                WebhookProcessingStatus.FAILED,
                result.message,
              );
            }

            return {
              ...result,
              eventId,
              messageId: message.id,
              attempts: message.attempts,
            };
          } catch (error) {
            this.logger.error(
              `Error processing R2 queue message: ${getErrorMessage(error)}`,
              {
                eventId,
                messageId: message.id,
                error: getErrorStack(error),
              },
            );

            return {
              success: false,
              message: getErrorMessage(error),
              eventId,
              messageId: message.id,
              attempts: message.attempts,
            };
          }
        }),
      );

      const processed = results.filter(
        (r) => r.status === 'fulfilled' && r.value.success,
      ).length;
      const failed = results.length - processed;
      const processingTimeMs = Date.now() - startTime;

      this.logger.log(
        `R2 queue processing completed: ${processed} processed, ${failed} failed in ${processingTimeMs}ms`,
        { processed, failed, processingTimeMs, workerId },
      );

      return {
        success: true,
        processed,
        failed,
        processingTimeMs,
        results: results.map((r) =>
          r.status === 'fulfilled'
            ? r.value
            : { success: false, message: 'Processing failed' },
        ),
      };
    } catch (error) {
      const processingTimeMs = Date.now() - startTime;
      this.logger.error(
        `R2 queue processing error: ${getErrorMessage(error)}`,
        {
          processingTimeMs,
          error: getErrorStack(error),
          payloadSize: JSON.stringify(payload).length,
        },
      );
      throw error;
    }
  }

  /**
   * Validate security headers
   */
  private validateSecurityHeaders(headers: Record<string, string>): void {
    const userAgent = headers['user-agent'] || headers['User-Agent'];
    if (userAgent && !userAgent.toLowerCase().includes('cloudflare')) {
      this.logger.warn('Invalid User-Agent for webhook', { userAgent });
      throw new UnauthorizedException('Invalid User-Agent');
    }

    const contentType = headers['content-type'] || headers['Content-Type'];
    if (
      contentType &&
      !contentType.toLowerCase().includes('application/json')
    ) {
      throw new BadRequestException(
        'Invalid Content-Type - must be application/json',
      );
    }

    for (const [key, value] of Object.entries(headers)) {
      if (
        typeof value === 'string' &&
        (value.includes('\n') || value.includes('\r'))
      ) {
        this.logger.warn('Potential header injection detected', { key });
        throw new BadRequestException('Invalid header format');
      }
    }
  }

  /**
   * RFC 9421 compliant signature verification
   */
  private verifyQueueSignature(payload: string, signatureHeader: string): void {
    if (!this.queueSecret) {
      throw new UnauthorizedException(
        'Webhook signature secret not configured',
      );
    }

    if (!signatureHeader?.trim()) {
      throw new UnauthorizedException('Missing webhook signature');
    }

    try {
      if (signatureHeader.length > 512) {
        throw new Error('Signature header too long');
      }

      if (signatureHeader.includes('\n') || signatureHeader.includes('\r')) {
        throw new Error('Invalid signature header format');
      }

      if (signatureHeader.includes('sig1=')) {
        this.verifyRFC9421Signature(payload, signatureHeader);
      } else {
        this.verifySimpleHMAC(payload, signatureHeader);
      }

      this.logger.debug('Webhook signature verification successful');
    } catch (error) {
      this.logger.warn('Webhook signature verification failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
        signatureLength: signatureHeader.length,
        payloadLength: payload.length,
      });
      throw new UnauthorizedException('Invalid webhook signature');
    }
  }

  /**
   * Verify RFC 9421 compliant signature with timestamp validation
   */
  private verifyRFC9421Signature(
    payload: string,
    signatureHeader: string,
  ): void {
    const params = this.parseSignatureParameters(signatureHeader);

    const timestamp =
      params.t || params.time ? Number(params.t || params.time) : null;
    const signature = params.sig1;

    if (!signature) {
      throw new Error('Missing sig1 parameter in signature');
    }

    if (timestamp) {
      const MAX_AGE_MS = 5 * 60 * 1000; // 5 minutes
      const now = Date.now();
      const signatureAge = Math.abs(now - timestamp * 1000);

      if (signatureAge > MAX_AGE_MS) {
        throw new Error(
          `Signature expired (age: ${Math.round(signatureAge / 1000)}s)`,
        );
      }
    }

    const signatureInput = timestamp ? `${timestamp}.${payload}` : payload;

    const expectedSignature = createHmac('sha256', this.queueSecret)
      .update(signatureInput, 'utf8')
      .digest('hex');

    const providedSigBuffer = Buffer.from(signature, 'hex');
    const expectedSigBuffer = Buffer.from(expectedSignature, 'hex');

    if (
      providedSigBuffer.length !== expectedSigBuffer.length ||
      !timingSafeEqual(providedSigBuffer, expectedSigBuffer)
    ) {
      throw new Error('Signature verification failed');
    }
  }

  /**
   * Parse signature parameters from header (RFC 9421 format)
   */
  private parseSignatureParameters(
    signatureHeader: string,
  ): Record<string, string> {
    const params: Record<string, string> = {};

    const parts = signatureHeader.split(',').map((part) => part.trim());

    for (const part of parts) {
      const equalIndex = part.indexOf('=');
      if (equalIndex === -1) continue;

      const key = part.substring(0, equalIndex).trim();
      let value = part.substring(equalIndex + 1).trim();

      if (value.startsWith('"') && value.endsWith('"')) {
        value = value.slice(1, -1);
      }

      if (!R2QueueController.PARAM_NAME_REGEX.test(key)) {
        throw new Error(`Invalid parameter name: ${key}`);
      }

      if (value.length > 128) {
        throw new Error(`Parameter value too long: ${key}`);
      }

      params[key] = value;
    }

    return params;
  }

  /**
   * Verify simple HMAC signature (fallback for legacy support)
   */
  private verifySimpleHMAC(payload: string, signatureHeader: string): void {
    if (!R2QueueController.HMAC_SIGNATURE_REGEX.test(signatureHeader)) {
      throw new Error('Invalid HMAC signature format');
    }

    const expectedSignature = createHmac('sha256', this.queueSecret)
      .update(payload, 'utf8')
      .digest('hex');

    const providedSigBuffer = Buffer.from(signatureHeader, 'hex');
    const expectedSigBuffer = Buffer.from(expectedSignature, 'hex');

    if (
      providedSigBuffer.length !== expectedSigBuffer.length ||
      !timingSafeEqual(providedSigBuffer, expectedSigBuffer)
    ) {
      throw new Error('HMAC verification failed');
    }
  }

  /**
   * Check if the event is an object creation event
   */
  private isObjectCreatedEvent(action: string): boolean {
    return ['PutObject', 'CopyObject', 'CompleteMultipartUpload'].includes(
      action,
    );
  }

  /**
   * Handle ObjectCreated event from R2
   */
  private async handleObjectCreated(
    eventRecord: R2EventRecord,
    _webhookEventId: string,
  ): Promise<R2ProcessingResult> {
    const bucketName = eventRecord.bucket;
    const objectKey = decodeURIComponent(
      eventRecord.object.key.replace(/\+/g, ' '),
    );

    this.logger.log(
      `Processing R2 ${eventRecord.action} for ${bucketName}/${objectKey}`,
    );

    try {
      const keyParts = objectKey.split('/');
      if (keyParts.length < 3) {
        return {
          success: false,
          message:
            'Invalid object key format - expected folder/subfolder/filename',
        };
      }

      const _folder = keyParts[0];
      const assetId = keyParts[1];

      if (!assetId || assetId.trim() === '') {
        return {
          success: false,
          message: 'Asset ID not found in object key',
        };
      }

      const asset = await this.prisma.asset.findFirst({
        where: { id: assetId },
      });

      if (!asset) {
        this.logger.warn(
          `Asset not found for key ${objectKey}, assetId: ${assetId}`,
        );
        return {
          success: false,
          message: `Asset not found: ${assetId}`,
        };
      }

      const objectMetadata = await this.r2Service.getObjectMetadata(
        bucketName,
        objectKey,
      );

      if (!objectMetadata) {
        return {
          success: false,
          message: 'Failed to retrieve object metadata',
        };
      }

      await this.assetStatusService.updateStatus(assetId, AssetStatus.READY, {
        r2BucketName: bucketName,
        r2ObjectKey: objectKey,
        uploadedAt: new Date().toISOString(),
        contentLength: objectMetadata.contentLength,
        contentType: objectMetadata.contentType,
        eTag: objectMetadata.etag,
        lastModified: objectMetadata.lastModified?.toISOString(),
      });

      this.logger.log(`Successfully processed R2 upload for asset ${assetId}`, {
        assetId,
        bucket: bucketName,
        objectKey,
        contentType: objectMetadata.contentType,
        size: objectMetadata.contentLength,
      });

      return {
        success: true,
        message: 'Asset upload processed successfully',
        assetId,
      };
    } catch (error) {
      this.logger.error(
        `Error processing ObjectCreated event: ${getErrorMessage(error)}`,
        {
          bucket: bucketName,
          objectKey,
          error: getErrorStack(error),
        },
      );

      return {
        success: false,
        message: `Processing failed: ${getErrorMessage(error)}`,
        error: error as Error,
      };
    }
  }

  /**
   * Handle ObjectDeleted event from R2
   */
  private async handleObjectDeleted(
    eventRecord: R2EventRecord,
    _webhookEventId: string,
  ): Promise<R2ProcessingResult> {
    const bucketName = eventRecord.bucket;
    const objectKey = decodeURIComponent(
      eventRecord.object.key.replace(/\+/g, ' '),
    );

    this.logger.log(
      `Processing R2 ${eventRecord.action} for ${bucketName}/${objectKey}`,
    );

    try {
      const keyParts = objectKey.split('/');
      if (keyParts.length < 3) {
        return {
          success: false,
          message:
            'Invalid object key format - expected folder/subfolder/filename',
        };
      }

      const assetId = keyParts[1];

      if (!assetId || assetId.trim() === '') {
        return {
          success: false,
          message: 'Asset ID not found in object key',
        };
      }

      const asset = await this.prisma.asset.findUnique({
        where: { id: assetId },
      });

      if (!asset) {
        this.logger.warn(
          `Asset not found for deletion key ${objectKey}, assetId: ${assetId}`,
        );
        return {
          success: false,
          message: `Asset not found: ${assetId}`,
        };
      }

      await this.assetStatusService.updateStatus(assetId, AssetStatus.FAILED, {
        deletedAt: new Date().toISOString(),
        r2BucketName: bucketName,
        r2ObjectKey: objectKey,
      });

      this.logger.log(
        `Successfully processed R2 deletion for asset ${assetId}`,
        {
          assetId,
          bucket: bucketName,
          objectKey,
        },
      );

      return {
        success: true,
        message: 'Asset deletion processed successfully',
        assetId,
      };
    } catch (error) {
      this.logger.error(
        `Error processing ObjectDeleted event: ${getErrorMessage(error)}`,
        {
          bucket: bucketName,
          objectKey,
          error: getErrorStack(error),
        },
      );

      return {
        success: false,
        message: `Processing failed: ${getErrorMessage(error)}`,
        error: error as Error,
      };
    }
  }

  /**
   * Build deterministic event ID for deduplication
   */
  private buildDeterministicEventId(event: R2EventRecord): string {
    const key = `${event.account}:${event.bucket}:${event.object.key}:${event.action}:${event.eventTime}`;
    return `r2_${createHash('sha1').update(key).digest('hex')}`;
  }
}
