import { WebhookProcessingStatus } from '@prisma/client';

/**
 * Interface representing a Mux webhook event stored in the database.
 * Used to ensure idempotency and track processing status.
 */
export interface MuxWebhookEvent {
  id: string;
  eventId: string;
  eventType: string;
  payload: Record<string, unknown>;
  assetId: string | null;
  status: WebhookProcessingStatus;
  processingAttempts: number;
  lastAttemptAt: Date | null;
  errorMessage: string | null;
  createdAt: Date;
  updatedAt: Date;
}
