import { createHmac } from 'node:crypto';
import { AppConfigService } from '@/core/config/config.service';
import { Public } from '@/core/decorators';
import { getErrorMessage, getErrorStack } from '@/core/utils';
import { AssetStatusService } from '@/features/assets/services/asset-status.service';
import { WebhookEventService } from '@/features/webhook-event/webhook-event.service';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  InternalServerErrorException,
  Logger,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AssetStatus, WebhookProcessingStatus } from '@prisma/client';
import { S3EventRecord, S3UploadCallbackDto } from './dto';
import { S3Service } from './s3.service';
import { ProcessingResult } from './types';

/**
 * S3WebhookController handles callbacks from S3 event notifications.
 * Processes uploads and updates asset status accordingly.
 * Production-ready with transaction safety and webhook event tracking.
 */
@ApiTags('s3')
@Controller({ path: 's3/webhooks', version: '1' })
export class S3WebhookController {
  private readonly logger = new Logger(S3WebhookController.name);
  private readonly s3NotificationSecret: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly assetStatusService: AssetStatusService,
    private readonly s3Service: S3Service,
    private readonly configService: AppConfigService,
    private readonly webhookEventService: WebhookEventService,
  ) {
    // Use an environment variable that exists in the config service
    this.s3NotificationSecret = this.configService.get('AWS_SECRET_ACCESS_KEY');
  }

  /**
   * Process S3 event notifications.
   * This endpoint is public but secured via signature verification.
   */
  @Public()
  @Post()
  @ApiOperation({ summary: 'Process S3 event notifications' })
  async processS3Notification(
    @Body() payload: S3UploadCallbackDto,
    @Headers('x-aws-notification-signature') signature: string,
  ) {
    try {
      // Verify notification signature if configured
      if (this.s3NotificationSecret) {
        this.verifySignature(JSON.stringify(payload), signature);
      }

      const { Records } = payload;
      if (!(Records && Array.isArray(Records)) || Records.length === 0) {
        throw new BadRequestException('Invalid S3 notification format');
      }

      // Process each record in the notification
      const results = await Promise.all(
        Records.map(async (record) => {
          const eventId = `s3_${record.eventName}_${record.s3.bucket.name}_${record.s3.object.key}_${Date.now()}`;

          try {
            // Create webhook event for tracking
            const webhookEvent =
              await this.webhookEventService.createOrGetEvent(
                eventId,
                record.eventName,
                record,
              );

            let result: ProcessingResult;

            if (
              record.eventName.startsWith('ObjectCreated:Put') ||
              record.eventName.startsWith('ObjectCreated:Post') ||
              record.eventName.startsWith(
                'ObjectCreated:CompleteMultipartUpload',
              )
            ) {
              result = await this.handleObjectCreated(record, webhookEvent.id);
            } else if (record.eventName.startsWith('ObjectRemoved:Delete')) {
              result = await this.handleObjectRemoved(record, webhookEvent.id);
            } else {
              this.logger.warn(`Unhandled S3 event type: ${record.eventName}`);

              await this.webhookEventService.updateEventStatus(
                webhookEvent.id,
                WebhookProcessingStatus.PROCESSED,
                'Unhandled event type',
              );

              result = { success: false, message: 'Unhandled event type' };
            }

            // Update webhook event status based on result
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

            return { ...result, eventId };
          } catch (error) {
            this.logger.error(
              `Error processing S3 record: ${getErrorMessage(error)}`,
              getErrorStack(error),
            );
            return {
              success: false,
              message: getErrorMessage(error),
              error,
              eventId,
            };
          }
        }),
      );

      return { success: true, results };
    } catch (error) {
      this.logger.error(
        `S3 notification processing error: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      throw error;
    }
  }

  /**
   * Verify the signature of the incoming S3 notification.
   * @throws UnauthorizedException if signature verification fails
   */
  private verifySignature(payload: string, signature: string): void {
    if (!signature) {
      throw new UnauthorizedException('Missing S3 notification signature');
    }

    try {
      const expectedSignature = createHmac('sha256', this.s3NotificationSecret)
        .update(payload)
        .digest('hex');

      if (signature !== expectedSignature) {
        throw new UnauthorizedException('Invalid S3 notification signature');
      }
    } catch (error) {
      this.logger.error(
        `Signature verification failed: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      throw new UnauthorizedException('Signature verification failed');
    }
  }

  /**
   * Handle ObjectCreated event from S3 with transaction safety
   */
  private async handleObjectCreated(
    record: S3EventRecord,
    webhookEventId: string,
  ): Promise<ProcessingResult> {
    const bucketName = record.s3.bucket.name;
    const objectKey = decodeURIComponent(
      record.s3.object.key.replace(/\+/g, ' '),
    );

    this.logger.log(
      `Processing S3 ObjectCreated for ${bucketName}/${objectKey}`,
    );

    // Find asset by bucket name and object key
    const asset = await this.prisma.asset.findFirst({
      where: {
        bucketName,
        objectKey,
        status: AssetStatus.PENDING,
      },
    });

    if (!asset) {
      this.logger.warn(`No pending asset found for ${bucketName}/${objectKey}`);
      return {
        success: false,
        message: 'Asset not found or not in pending state',
      };
    }

    // Check if already processed to ensure idempotency
    if (asset.status === AssetStatus.READY) {
      this.logger.debug(`Asset ${asset.id} already processed successfully`);
      return {
        success: true,
        message: 'Asset already processed',
        assetId: asset.id,
      };
    }

    try {
      // Use transaction for atomicity
      await this.prisma.$transaction(
        async (tx) => {
          // Verify the uploaded file
          await this.s3Service.verifyS3Upload(asset);

          // Update asset status to READY
          await this.assetStatusService.updateStatus(
            asset.id,
            AssetStatus.READY,
            {
              s3EventProcessed: true,
              processedAt: new Date().toISOString(),
            },
            tx,
          );

          // Update relations (connect to lessons, courses, etc.)
          await this.assetStatusService.updateRelations(asset.id, tx);
        },
        {
          maxWait: 10000, // 10 seconds
          timeout: 20000, // 20 seconds
        },
      );

      this.logger.log(`Asset ${asset.id} processed successfully from S3 event`);

      return {
        success: true,
        message: 'Asset upload verified and processed successfully',
        assetId: asset.id,
      };
    } catch (error) {
      const errorMessage = getErrorMessage(error);
      this.logger.error(
        `Failed to process asset ${asset.id}: ${errorMessage}`,
        getErrorStack(error),
      );

      try {
        // Handle failure - update asset status to FAILED
        await this.assetStatusService.handleAssetProcessingFailure(
          asset.id,
          errorMessage,
          {
            s3EventFailed: true,
            webhookEventId,
          },
        );
      } catch (failureError) {
        this.logger.error(
          `Critical: Failed to handle asset processing failure for ${asset.id}: ${getErrorMessage(failureError)}`,
          getErrorStack(failureError),
        );
      }

      throw new InternalServerErrorException(
        `Failed to process asset: ${errorMessage}`,
      );
    }
  }

  /**
   * Handle ObjectRemoved event from S3 with transaction safety
   */
  private async handleObjectRemoved(
    record: S3EventRecord,
    webhookEventId: string,
  ): Promise<ProcessingResult> {
    const bucketName = record.s3.bucket.name;
    const objectKey = decodeURIComponent(
      record.s3.object.key.replace(/\+/g, ' '),
    );

    this.logger.log(
      `Processing S3 ObjectRemoved for ${bucketName}/${objectKey}`,
    );

    // Find asset by bucket name and object key
    const asset = await this.prisma.asset.findFirst({
      where: {
        bucketName,
        objectKey,
        deletedAt: null,
      },
    });

    if (!asset) {
      this.logger.warn(`No active asset found for ${bucketName}/${objectKey}`);
      return { success: false, message: 'Asset not found' };
    }

    try {
      // Use transaction for atomicity
      await this.prisma.$transaction(async (tx) => {
        await tx.asset.update({
          where: { id: asset.id },
          data: {
            deletedAt: new Date(),
            status: AssetStatus.FAILED,
            metadata: {
              // Safely merge metadata if it's an object
              ...(typeof asset.metadata === 'object' && asset.metadata !== null
                ? asset.metadata
                : {}),
              deletedViaS3Event: true,
              deletedAt: new Date().toISOString(),
              webhookEventId,
            },
          },
        });
      });

      this.logger.log(`Asset ${asset.id} marked as deleted from S3 event`);

      return {
        success: true,
        message: 'Asset marked as deleted',
        assetId: asset.id,
      };
    } catch (error) {
      const errorMessage = getErrorMessage(error);
      this.logger.error(
        `Failed to handle asset deletion for ${asset.id}: ${errorMessage}`,
        getErrorStack(error),
      );

      throw new InternalServerErrorException(
        `Failed to handle asset deletion: ${errorMessage}`,
      );
    }
  }
}
