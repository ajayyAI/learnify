import { PrismaModule } from "@/infrastructure/prisma/prisma.module";
import { Module } from "@nestjs/common";
import { WebhookCleanupController } from "./controllers/webhook-cleanup.controller";
import { WebhookCleanupService } from "./services/webhook-cleanup.service";
import { WebhookEventService } from "./services/webhook-event.service";

/**
 * Module for handling webhook-related functionality
 * Includes services for webhook event cleanup and management
 */
@Module({
  imports: [PrismaModule],
  controllers: [WebhookCleanupController],
  providers: [WebhookCleanupService, WebhookEventService],
  exports: [WebhookCleanupService, WebhookEventService],
})
export class WebhookModule {}
