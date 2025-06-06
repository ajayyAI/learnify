import { ResourceContentType } from '@/core/types';
import { AssetType, ResourceType } from '@prisma/client';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';
import { MimeTypeUtil } from '../utils/mime-type.util';

/**
 * Schema for lesson resource creation (both internal and external types)
 */
const LessonResourceSchema = z
  .object({
    lessonId: z.string().trim().min(1, 'Lesson ID is required'),
    resourceTitle: z
      .string()
      .trim()
      .min(1, 'Resource title is required')
      .max(255, 'Resource title too long'),
    resourceType: z.nativeEnum(ResourceType).default(ResourceType.INTERNAL),

    // Fields that may be required depending on resource type
    externalUrl: z.string().url('Please provide a valid URL').optional(),
    fileName: z.string().optional(),
    mimeType: z.string().optional(),
    fileSizeBytes: z.number().int().positive().optional(),
    altText: z.string().optional(),
    metadata: z
      .record(z.union([z.string(), z.number(), z.boolean()]))
      .optional(),
  })
  .superRefine((data, ctx) => {
    // Validation for external resources
    if (data.resourceType === ResourceType.EXTERNAL) {
      if (!data.externalUrl) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'External URL is required for external resources',
          path: ['externalUrl'],
        });
      }
    }
    // Validation for internal resources
    else if (data.resourceType === ResourceType.INTERNAL) {
      if (!data.fileName) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'File name is required for internal resources',
          path: ['fileName'],
        });
      }

      if (!data.mimeType) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'MIME type is required for internal resources',
          path: ['mimeType'],
        });
      }

      if (!data.fileSizeBytes) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'File size is required for internal resources',
          path: ['fileSizeBytes'],
        });
      }
    }
  });

/**
 * DTO for creating a lesson resource (internal or external)
 */
export class LessonResourceDto extends createZodDto(LessonResourceSchema) {
  /**
   * Determines asset type based on MIME type (only for internal resources)
   */
  get type(): AssetType {
    if (this.resourceType === ResourceType.EXTERNAL) {
      // For external resources, defaults to OTHER
      // This won't actually be used when creating external resources
      return AssetType.OTHER;
    }

    // For internal resources, mimeType should be defined due to schema validation
    if (!this.mimeType) {
      throw new Error('MIME type is required for internal resources');
    }

    return MimeTypeUtil.getAssetTypeFromMimeType(this.mimeType);
  }
}

// ====================================================================
/**
 * Schema for base resource response
 */
const BaseResourceResponseSchema = z.object({
  id: z.string(),
  title: z.string(),
  resourceType: z.nativeEnum(ResourceType),
});

/**
 * Schema for external resource response
 */
const ExternalResourceResponseSchema = BaseResourceResponseSchema.extend({
  resourceType: z.literal(ResourceType.EXTERNAL),
  externalUrl: z.string().url(),
});

/**
 * Schema for internal resource response
 */
const InternalResourceResponseSchema = BaseResourceResponseSchema.extend({
  resourceType: z.literal(ResourceType.INTERNAL),
  assetId: z.string(),
  contentType: z.nativeEnum(ResourceContentType),
  fileName: z.string().optional(),
  mimeType: z.string().optional(),
  fileSizeBytes: z.number().int().positive().optional(),
});

/**
 * Schema for unified resource response (union type)
 * Note: This schema is for validation only and cannot be used with createZodDto
 * because discriminated unions don't have statically known members
 */
const ResourceResponseSchema = z.discriminatedUnion('resourceType', [
  ExternalResourceResponseSchema,
  InternalResourceResponseSchema,
]);

/**
 * Base resource response DTO
 */
export class BaseResourceResponseDto extends createZodDto(
  BaseResourceResponseSchema,
) {}

/**
 * External resource response DTO
 */
export class ExternalResourceResponseDto extends createZodDto(
  ExternalResourceResponseSchema,
) {}

/**
 * Internal resource response DTO
 */
export class InternalResourceResponseDto extends createZodDto(
  InternalResourceResponseSchema,
) {}

/**
 * Type representing the union of both resource types
 * Use this type for function signatures instead of a class
 */
export type ResourceResponse = z.infer<typeof ResourceResponseSchema>;
