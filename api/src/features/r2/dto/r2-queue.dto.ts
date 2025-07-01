import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

/**
 * Enhanced Zod schema for R2 event record validation
 */
export const R2EventRecordSchema = z
  .object({
    account: z
      .string()
      .trim()
      .min(1, 'Account ID is required')
      .max(255, 'Account ID too long')
      .regex(/^[a-zA-Z0-9]{32}$/, 'Invalid Cloudflare account ID format'),
    action: z.enum(
      [
        'PutObject',
        'CopyObject',
        'CompleteMultipartUpload',
        'DeleteObject',
        'LifecycleDeletion',
      ],
      {
        errorMap: () => ({ message: 'Invalid R2 action type' }),
      },
    ),
    bucket: z
      .string()
      .trim()
      .min(3, 'Bucket name must be at least 3 characters')
      .max(63, 'Bucket name must be at most 63 characters')
      .regex(/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/, 'Invalid bucket name format'),
    eventTime: z
      .string()
      .datetime({ message: 'Event time must be valid ISO 8601 timestamp' })
      .refine((val) => {
        const date = new Date(val);
        const now = new Date();
        const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        const oneHourFuture = new Date(now.getTime() + 60 * 60 * 1000);
        return date >= oneDayAgo && date <= oneHourFuture;
      }, 'Event time must be within reasonable time range'),
    object: z.object({
      key: z
        .string()
        .trim()
        .min(1, 'Object key is required')
        .max(1024, 'Object key too long')
        .refine(
          (val) => !val.includes('../') && !val.startsWith('/'),
          'Object key contains invalid path traversal characters',
        ),
      size: z
        .number()
        .int()
        .min(0)
        .max(5 * 1024 * 1024 * 1024)
        .optional(),
      eTag: z
        .string()
        .regex(/^"?[a-fA-F0-9]{32}(-\d+)?"?$/)
        .optional(),
    }),
    copySource: z
      .object({
        bucket: z
          .string()
          .min(3)
          .max(63)
          .regex(/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/),
        object: z.string().min(1).max(1024),
      })
      .optional(),
  })
  .strict();

/**
 * Enhanced Zod schema for R2 queue message validation
 */
export const R2QueueMessageSchema = z
  .object({
    id: z
      .string()
      .trim()
      .min(1, 'Message ID is required')
      .max(255, 'Message ID too long')
      .regex(/^[a-zA-Z0-9_-]+$/, 'Invalid message ID format'),
    body: R2EventRecordSchema,
    attempts: z
      .number()
      .int()
      .min(1, 'Attempts must be at least 1')
      .max(10, 'Too many attempts'),
    timestamp: z.coerce.date(),
  })
  .strict();

/**
 * Enhanced Zod schema for R2 queue batch payload validation
 */
export const R2QueueBatchSchema = z
  .object({
    messages: z
      .array(R2QueueMessageSchema)
      .min(1, 'At least one message is required')
      .max(100, 'Batch size cannot exceed 100 messages')
      .refine((messages) => {
        const ids = messages.map((m) => m.id);
        return new Set(ids).size === ids.length;
      }, 'Duplicate message IDs are not allowed'),
  })
  .strict();

/**
 * DTO for R2 queue batch processing with enhanced validation
 */
export class R2QueueBatchDto extends createZodDto(R2QueueBatchSchema) {}

/**
 * Enhanced Zod schema for webhook signature validation headers
 */
export const R2WebhookHeadersSchema = z
  .object({
    'webhook-signature': z.string().optional(),
    'cf-webhook-auth': z.string().optional(),
    'cf-webhook-signature': z.string().optional(),
    'cf-worker-id': z.string().max(255).optional(),
    'user-agent': z
      .string()
      .optional()
      .refine(
        (val) => !val || val.toLowerCase().includes('cloudflare'),
        'Invalid user agent - must be from Cloudflare',
      ),
    'content-type': z
      .string()
      .optional()
      .refine(
        (val) => !val || val.toLowerCase().includes('application/json'),
        'Content type must be application/json',
      ),
  })
  .refine(
    (data) =>
      data['webhook-signature'] ||
      data['cf-webhook-auth'] ||
      data['cf-webhook-signature'],
    'At least one webhook signature header is required',
  );

/**
 * DTO for webhook headers validation
 */
export class R2WebhookHeadersDto extends createZodDto(R2WebhookHeadersSchema) {}
