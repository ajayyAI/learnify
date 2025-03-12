import { createZodDto } from "nestjs-zod";
import { z } from "zod";

/**
 * Schema for S3 event notifications
 * Based on the Amazon S3 Event Notification structure
 * @see https://docs.aws.amazon.com/AmazonS3/latest/userguide/notification-content-structure.html
 */
export const S3EventRecordSchema = z.object({
  eventName: z.string().nonempty(),
  s3: z.object({
    bucket: z.object({
      name: z.string().nonempty(),
    }),
    object: z.object({
      key: z.string().nonempty(),
      size: z.number().optional(),
      eTag: z.string().optional(),
    }),
  }),
});

const S3UploadCallbackSchemaForEvent = z
  .object({
    Records: z.array(S3EventRecordSchema),
  })
  .strict();

/**
 * Type for S3 event record
 */
export type S3EventRecord = z.infer<typeof S3EventRecordSchema>;

/**
 * DTO for S3 event notifications
 * Based on the Amazon S3 Event Notification structure
 * @see https://docs.aws.amazon.com/AmazonS3/latest/userguide/notification-content-structure.html
 */
export class S3UploadCallbackDto extends createZodDto(
  S3UploadCallbackSchemaForEvent,
) {}
