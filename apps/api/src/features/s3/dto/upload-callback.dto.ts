import { createZodDto } from "nestjs-zod";
import { z } from "zod";

/**
 * Schema for S3 upload completion callback
 */
export const S3UploadCallbackSchema = z
  .object({
    assetId: z.string().trim(),
    etag: z.string().optional(),
    bucket: z.string(),
    key: z.string(),
    version: z.string().optional(),
  })
  .strict();

/**
 * DTO for S3 upload completion callback
 */
export class S3UploadCallbackDto extends createZodDto(S3UploadCallbackSchema) {}
