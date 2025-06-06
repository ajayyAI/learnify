import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { AssetStatusService } from '../assets/services/asset-status.service';
import { S3WebhookController } from './s3.controller';
import { S3Service } from './s3.service';

/**
 * S3Module provides services for interacting with AWS S3 storage
 * and handling S3 webhook notifications for asset uploads.
 */
@Module({
  imports: [PrismaModule],
  controllers: [S3WebhookController],
  providers: [S3Service, AssetStatusService],
  exports: [S3Service],
})
export class S3Module {}
