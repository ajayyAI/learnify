import { PrismaModule } from '@/infrastructure/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { WebhookEventService } from './webhook-event.service';

/**
 * Module for handling webhook event management functionality
 * Provides services for webhook event persistence and tracking
 * Note: Webhook cleanup functionality has been moved to the admin cleanup module
 */
@Module({
  imports: [PrismaModule],
  providers: [WebhookEventService],
  exports: [WebhookEventService],
})
export class WebhookEventModule {}
