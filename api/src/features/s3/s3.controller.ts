import { createHmac } from 'node:crypto';
import { AppConfigService } from '@/core/config/config.service';
import { Public } from '@/core/decorators';
import { getErrorMessage, getErrorStack } from '@/core/utils';
import { AssetStatusService } from '@/features/assets/services/asset-status.service';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  Logger,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AssetStatus } from '@prisma/client';
import { S3EventRecord, S3UploadCallbackDto } from './dto';
import { S3Service } from './s3.service';
import { ProcessingResult } from './types';

/**
 * S3WebhookController handles callbacks from S3 event notifications.
 * Processes uploads and updates asset status accordingly.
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
          try {
            if (
              record.eventName.startsWith('ObjectCreated:Put') ||
              record.eventName.startsWith('ObjectCreated:Post') ||
              record.eventName.startsWith(
                'ObjectCreated:CompleteMultipartUpload',
              )
            ) {
              return await this.handleObjectCreated(record);
            }

            if (record.eventName.startsWith('ObjectRemoved:Delete')) {
              return await this.handleObjectRemoved(record);
            }

            this.logger.warn(`Unhandled S3 event type: ${record.eventName}`);
            return { success: false, message: 'Unhandled event type' };
          } catch (error) {
            this.logger.error(
              `Error processing S3 record: ${getErrorMessage(error)}`,
              getErrorStack(error),
            );
            return { success: false, message: getErrorMessage(error), error };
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
   * Handle ObjectCreated event from S3
   */
  private async handleObjectCreated(
    record: S3EventRecord,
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

    try {
      // Verify the uploaded file
      await this.s3Service.verifyS3Upload(asset);

      // Update asset status to READY
      await this.assetStatusService.updateStatus(asset.id, AssetStatus.READY);

      // Update relations (connect to lessons, courses, etc.)
      await this.assetStatusService.updateRelations(asset.id);

      return {
        success: true,
        message: 'Asset upload verified and processed successfully',
        assetId: asset.id,
      };
    } catch (error) {
      this.logger.error(
        `Failed to process asset ${asset.id}: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );

      // Update asset status to FAILED
      await this.assetStatusService.updateStatus(asset.id, AssetStatus.FAILED, {
        error: getErrorMessage(error),
      });

      return {
        success: false,
        message: getErrorMessage(error),
        assetId: asset.id,
      };
    }
  }

  /**
   * Handle ObjectRemoved event from S3
   */
  private async handleObjectRemoved(
    record: S3EventRecord,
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

    await this.prisma.asset.update({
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
        },
      },
    });

    return {
      success: true,
      message: 'Asset marked as deleted',
      assetId: asset.id,
    };
  }
}
