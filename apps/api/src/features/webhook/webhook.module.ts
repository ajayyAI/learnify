import { PrismaModule } from "@/infrastructure/prisma/prisma.module";
import { Module } from "@nestjs/common";
import { ScheduleModule } from "@nestjs/schedule";
import { WebhookCleanupController } from "./controllers/webhook-cleanup.controller";
import { WebhookCleanupService } from "./services/webhook-cleanup.service";
import { WebhookEventService } from "./services/webhook-event.service";

/**
 * Module for handling webhook-related functionality
 * Includes services for webhook event cleanup and management
 */
@Module({
  imports: [
    PrismaModule,
    ScheduleModule.forRoot(), // Register schedule module for cron jobs
  ],
  controllers: [WebhookCleanupController],
  providers: [WebhookCleanupService, WebhookEventService],
  exports: [WebhookCleanupService, WebhookEventService],
})
export class WebhookModule {}
