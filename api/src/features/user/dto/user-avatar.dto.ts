import { AssetType } from '@prisma/client';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

/**
 * Schema for user avatar asset creation
 * Extends the BaseAssetSchema and adds a userId field.
 */
const UserAvatarSchema = z
  .object({
    userId: z.string().trim().min(1, 'User ID is required'),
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
  })
  .refine((data) => data.mimeType.startsWith('image/'), {
    message: 'User avatar must be an image file',
    path: ['mimeType'],
  });

/**
 * DTO for creating a user avatar asset
 */
export class UserAvatarDto extends createZodDto(UserAvatarSchema) {
  readonly type = AssetType.IMAGE;
}
