import { getErrorMessage, getErrorStack } from '@/core/utils';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';
import { Injectable, Logger } from '@nestjs/common';
import { WebhookProcessingStatus } from '@prisma/client';
import { Prisma } from '@prisma/client';

/**
 * Interface representing a webhook event as stored in the database.
 * Maps to the WebhookEvent model in Prisma schema.
 */
export interface WebhookEvent {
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
 * Service for managing webhook events persistence across the application.
 * Provides methods for creating, updating, and retrieving webhook events.
 * Ensures idempotency by tracking event IDs and processing status.
 */
@Injectable()
export class WebhookEventService {
  private readonly logger = new Logger(WebhookEventService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Find a webhook event by its ID
   *
   * @param eventId - The unique ID of the webhook event
   * @returns The webhook event or null if not found
   */
  async findById(eventId: string): Promise<WebhookEvent | null> {
    try {
      const event = await this.prisma.webhookEvent.findUnique({
        where: { id: eventId },
      });

      return event as WebhookEvent | null;
    } catch (error) {
      this.logger.error(
        `Error finding webhook event ${eventId}: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      return null;
    }
  }

  /**
   * Creates a new webhook event record or returns an existing one if the event has been received before.
   * This ensures idempotency in webhook processing.
   *
   * @param eventId - The unique ID of the webhook event
   * @param eventType - The type of the webhook event
   * @param payload - The complete webhook payload
   * @returns The created or existing webhook event record
   */
  async createOrGetEvent(
    eventId: string,
    eventType: string,
    // biome-ignore lint/suspicious/noExplicitAny: <explanation>
    payload: Record<string, any>,
  ): Promise<WebhookEvent> {
    try {
      // Check if this event has been processed before
      const existingEvent = await this.findById(eventId);

      if (existingEvent) {
        this.logger.debug(
          `Webhook event ${eventId} already exists with status ${existingEvent.status}`,
        );
        return existingEvent;
      }

      // Create a new event record
      const newEvent = await this.prisma.webhookEvent.create({
        data: {
          id: eventId,
          event: eventType,
          payload: JSON.stringify(payload),
          status: WebhookProcessingStatus.PENDING,
          attempts: 0,
          receivedAt: new Date(),
        },
      });

      this.logger.debug(`Created new webhook event record for ${eventId}`);
      return newEvent as WebhookEvent;
    } catch (error: unknown) {
      // If the event already exists (unique constraint violation), return the existing one
      if (error instanceof Error && 'code' in error && error.code === 'P2002') {
        this.logger.log(
          `Webhook event ${eventId} already exists, retrieving existing record`,
        );
        const existing = await this.findById(eventId);
        if (existing) {
          return existing;
        }
      }

      this.logger.error(
        `Error creating webhook event record: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      throw error;
    }
  }

  /**
   * Mark a webhook event as processed
   *
   * @param eventId - The ID of the webhook event to mark as processed
   * @param tx - Optional transaction client for atomic operations
   * @returns The updated webhook event
   */
  async markAsProcessed(
    eventId: string,
    tx?: Prisma.TransactionClient,
  ): Promise<WebhookEvent | null> {
    try {
      const client = tx || this.prisma;

      const updated = await client.webhookEvent.update({
        where: { id: eventId },
        data: {
          status: WebhookProcessingStatus.PROCESSED,
          attempts: { increment: 1 },
          processedAt: new Date(),
          lastAttemptAt: new Date(),
        },
      });

      return updated as WebhookEvent;
    } catch (error: unknown) {
      this.logger.error(
        `Error marking webhook event ${eventId} as processed: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      return null;
    }
  }

  /**
   * Mark a webhook event as failed
   *
   * @param eventId - The ID of the webhook event to mark as failed
   * @param errorMessage - The error message explaining why processing failed
   * @param tx - Optional transaction client for atomic operations
   * @returns The updated webhook event
   */
  async markAsFailed(
    eventId: string,
    errorMessage: string,
    tx?: Prisma.TransactionClient,
  ): Promise<WebhookEvent | null> {
    try {
      const client = tx || this.prisma;

      const updated = await client.webhookEvent.update({
        where: { id: eventId },
        data: {
          status: WebhookProcessingStatus.FAILED,
          attempts: { increment: 1 },
          errorMessage,
          lastAttemptAt: new Date(),
        },
      });

      return updated as WebhookEvent;
    } catch (error: unknown) {
      this.logger.error(
        `Error marking webhook event ${eventId} as failed: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      return null;
    }
  }

  /**
   * Updates the processing status of a webhook event.
   * This method is provided for compatibility with existing code.
   *
   * @param id - The ID of the webhook event record
   * @param status - The new processing status
   * @param errorMessage - Optional error message if processing failed
   * @param tx - Optional transaction client for atomic operations
   * @returns The updated webhook event
   */
  async updateEventStatus(
    id: string,
    status: WebhookProcessingStatus,
    errorMessage?: string,
    tx?: Prisma.TransactionClient,
  ): Promise<WebhookEvent> {
    try {
      const client = tx || this.prisma;

      const updatedEvent = await client.webhookEvent.update({
        where: { id },
        data: {
          status,
          lastAttemptAt: new Date(),
          attempts: { increment: 1 },
          errorMessage: errorMessage || null,
          processedAt:
            status === WebhookProcessingStatus.PROCESSED
              ? new Date()
              : undefined,
        },
      });

      return updatedEvent as WebhookEvent;
    } catch (error: unknown) {
      this.logger.error(
        `Error updating webhook event status: ${getErrorMessage(error)}`,
        getErrorStack(error),
      );
      throw error;
    }
  }

  /**
   * Retrieves failed webhook events for retry processing.
   *
   * @param eventPrefix - Optional prefix to filter events by type (e.g., 'payment.', 'video.')
   * @param limit - Maximum number of events to retrieve
   * @param maxAttempts - Maximum number of processing attempts
   * @returns Array of failed webhook events
   */
  async getFailedEvents(
    eventPrefix?: string,
    limit = 10,
    maxAttempts = 5,
  ): Promise<WebhookEvent[]> {
    const whereClause: Prisma.WebhookEventWhereInput = {
      status: WebhookProcessingStatus.FAILED,
      attempts: { lt: maxAttempts },
    };

    // Add event prefix filter if provided
    if (eventPrefix) {
      whereClause.event = { startsWith: eventPrefix };
    }

    const failedEvents = await this.prisma.webhookEvent.findMany({
      where: whereClause,
      orderBy: { createdAt: 'asc' },
      take: limit,
    });

    return failedEvents as WebhookEvent[];
  }
}
