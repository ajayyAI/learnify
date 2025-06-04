import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export type AssetMetadata = Record<string, string | number | boolean>;

/**
 * Base schema for all asset creation operations
 * Provides common validation rules for asset properties
 */
export const BaseAssetSchema = z.object({
  fileName: z
    .string()
    .trim()
    .min(1, 'File name is required')
    .max(255, 'File name too long'),
  mimeType: z
    .string()
    .trim()
    .min(1, 'MIME type is required')
    .max(100, 'MIME type too long'),
  fileSizeBytes: z.number().int().positive('File size must be positive'),
  altText: z.string().trim().optional(),
  metadata: z
    .record(z.string(), z.union([z.string(), z.number(), z.boolean()]))
    .optional(),
});

/**
 * Base DTO for all asset types
 * Extends all specific asset DTOs to ensure consistent validation
 */
export class BaseAssetDto extends createZodDto(BaseAssetSchema) {}
