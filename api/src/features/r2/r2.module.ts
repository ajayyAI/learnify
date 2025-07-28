import { CoreModule } from '@/core/core.module';
import { AssetStatusService } from '@/features/assets/services/asset-status.service';
import { WebhookEventService } from '@/features/webhook-event/webhook-event.service';
import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { R2QueueController } from './r2-queue.controller';
import { R2Service } from './r2.service';

/**
 * R2Module - Cloudflare R2 integration module
 * Provides R2 storage services and event handling via Cloudflare Queues
 * Security handled at CloudFlare edge level (WAF, Rate Limiting, Access Control)
 */
@Module({
  imports: [CoreModule, PrismaModule],
  controllers: [R2QueueController],
  providers: [R2Service, AssetStatusService, WebhookEventService],
  exports: [R2Service],
})
export class R2Module {}
