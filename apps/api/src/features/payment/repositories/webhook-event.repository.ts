import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable, Logger } from "@nestjs/common";
import { WebhookProcessingStatus } from "../constants";
import { WebhookEvent } from "../entities/webhook-event.entity";

/**
 * Repository for managing webhook events
 * Provides database-backed idempotency for webhook processing
 */
@Injectable()
export class WebhookEventRepository {
  private readonly logger = new Logger(WebhookEventRepository.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Find a webhook event by its ID
   * @param eventId Webhook event ID
   * @returns Webhook event or null if not found
   */
  async findById(eventId: string): Promise<WebhookEvent | null> {
    try {
      const event = await this.prisma.webhookEvent.findUnique({
        where: { id: eventId },
      });

      return event ? this.mapToEntity(event) : null;
    } catch (error) {
      this.logger.error(
        `Error finding webhook event ${eventId}: ${error.message}`,
        error.stack,
      );
      return null;
    }
  }

  /**
   * Create a new webhook event record
   * @param event Webhook event data
   * @returns Created webhook event
   */
  async create(event: {
    id: string;
    event: string;
    payload: string;
  }): Promise<WebhookEvent> {
    try {
      const created = await this.prisma.webhookEvent.create({
        data: {
          id: event.id,
          event: event.event,
          payload: event.payload,
          status: WebhookProcessingStatus.PENDING,
          attempts: 0,
          receivedAt: new Date(),
        },
      });

      return this.mapToEntity(created);
    } catch (error) {
      // If the event already exists (unique constraint violation), return the existing one
      if (error.code === "P2002") {
        this.logger.log(
          `Webhook event ${event.id} already exists, retrieving existing record`,
        );
        const existing = await this.findById(event.id);
        if (existing) {
          return existing;
        }
      }

      this.logger.error(
        `Error creating webhook event ${event.id}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Mark a webhook event as processed
   * @param eventId Webhook event ID
   * @returns Updated webhook event
   */
  async markAsProcessed(eventId: string): Promise<WebhookEvent | null> {
    try {
      const updated = await this.prisma.webhookEvent.update({
        where: { id: eventId },
        data: {
          status: WebhookProcessingStatus.PROCESSED,
          attempts: { increment: 1 },
          processedAt: new Date(),
          lastAttemptAt: new Date(),
        },
      });

      return this.mapToEntity(updated);
    } catch (error) {
      this.logger.error(
        `Error marking webhook event ${eventId} as processed: ${error.message}`,
        error.stack,
      );
      return null;
    }
  }

  /**
   * Mark a webhook event as failed
   * @param eventId Webhook event ID
   * @param errorMessage Error message
   * @returns Updated webhook event
   */
  async markAsFailed(
    eventId: string,
    errorMessage: string,
  ): Promise<WebhookEvent | null> {
    try {
      const updated = await this.prisma.webhookEvent.update({
        where: { id: eventId },
        data: {
          status: WebhookProcessingStatus.FAILED,
          attempts: { increment: 1 },
          errorMessage,
          lastAttemptAt: new Date(),
        },
      });

      return this.mapToEntity(updated);
    } catch (error) {
      this.logger.error(
        `Error marking webhook event ${eventId} as failed: ${error.message}`,
        error.stack,
      );
      return null;
    }
  }

  /**
   * Map Prisma webhook event to entity
   * @param prismaEvent Prisma webhook event
   * @returns Webhook event entity
   */
  private mapToEntity(prismaEvent: WebhookEvent): WebhookEvent {
    return {
      id: prismaEvent.id,
      event: prismaEvent.event,
      payload: prismaEvent.payload,
      status: prismaEvent.status,
      attempts: prismaEvent.attempts,
      errorMessage: prismaEvent.errorMessage,
      receivedAt: prismaEvent.receivedAt,
      processedAt: prismaEvent.processedAt,
      lastAttemptAt: prismaEvent.lastAttemptAt,
    };
  }
}
