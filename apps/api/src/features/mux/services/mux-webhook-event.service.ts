import { PrismaService } from "@/infrastructure/prisma/prisma.service";
import { Injectable, Logger } from "@nestjs/common";
import { WebhookProcessingStatus } from "@prisma/client";
import { Prisma } from "@prisma/client";
/**
 * Interface representing a Mux webhook event as stored in the database.
 * Maps to the WebhookEvent model in Prisma schema.
 */
export interface MuxWebhookEvent {
  id: string;
  event: string;
  payload: string;
  status: WebhookProcessingStatus;
  attempts: number;
  errorMessage: string | null;
  receivedAt: Date;
  processedAt: Date | null;
  lastAttemptAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Service for managing Mux webhook events persistence.
 * Provides methods for creating, updating, and retrieving webhook events.
 * Ensures idempotency by tracking event IDs and processing status.
 */
@Injectable()
export class MuxWebhookEventService {
  private readonly logger: Logger = new Logger(MuxWebhookEventService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Creates a new webhook event record or returns an existing one if the event has been received before.
   * This ensures idempotency in webhook processing.
   *
   * @param eventId - The unique ID of the webhook event from Mux
   * @param eventType - The type of the webhook event
   * @param payload - The complete webhook payload
   * @returns The created or existing webhook event record
   */
  public async createOrGetEvent(
    eventId: string,
    eventType: string,
    // biome-ignore lint/suspicious/noExplicitAny: <explanation>
    payload: Record<string, any>,
  ): Promise<MuxWebhookEvent> {
    try {
      // Check if this event has been processed before
      const existingEvent = await this.prisma.webhookEvent.findUnique({
        where: { id: eventId },
      });

      if (existingEvent) {
        this.logger.debug(
          `Webhook event ${eventId} already exists with status ${existingEvent.status}`,
        );
        return existingEvent as MuxWebhookEvent;
      }

      // Create a new event record
      const newEvent = await this.prisma.webhookEvent.create({
        data: {
          id: eventId,
          event: eventType,
          payload: JSON.stringify(payload),
          status: WebhookProcessingStatus.PENDING,
          attempts: 0,
        },
      });

      this.logger.debug(`Created new webhook event record for ${eventId}`);
      return newEvent as MuxWebhookEvent;
    } catch (error) {
      this.logger.error(
        `Error creating webhook event record: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Updates the processing status of a webhook event.
   *
   * @param id - The ID of the webhook event record
   * @param status - The new processing status
   * @param errorMessage - Optional error message if processing failed
   * @param tx - Optional transaction client for atomic operations
   * @returns The updated webhook event
   */
  public async updateEventStatus(
    id: string,
    status: WebhookProcessingStatus,
    errorMessage?: string,
    tx?: Prisma.TransactionClient,
  ): Promise<MuxWebhookEvent> {
    const client = tx || this.prisma;

    const updatedEvent = await client.webhookEvent.update({
      where: { id },
      data: {
        status,
        lastAttemptAt: new Date(),
        attempts: { increment: 1 },
        errorMessage: errorMessage || null,
        processedAt:
          status === WebhookProcessingStatus.PROCESSED ? new Date() : undefined,
      },
    });

    return updatedEvent as MuxWebhookEvent;
  }

  /**
   * Retrieves failed webhook events for retry processing.
   *
   * @param limit - Maximum number of events to retrieve
   * @param maxAttempts - Maximum number of processing attempts
   * @returns Array of failed webhook events
   */
  public async getFailedEvents(
    limit = 10,
    maxAttempts = 5,
  ): Promise<MuxWebhookEvent[]> {
    const failedEvents = await this.prisma.webhookEvent.findMany({
      where: {
        status: WebhookProcessingStatus.FAILED,
        attempts: { lt: maxAttempts },
        // Only get Mux webhook events
        event: { startsWith: "video." },
      },
      orderBy: { createdAt: "asc" },
      take: limit,
    });

    return failedEvents as MuxWebhookEvent[];
  }
}
