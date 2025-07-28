import { BaseAssetSchema } from '@/features/assets/dto/base-asset.dto';
import { MimeTypeUtil } from '@/features/assets/utils/mime-type.util';
import { AssetType } from '@prisma/client';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

/**
 * Schema for course thumbnail asset creation
 */
const CourseThumbnailSchema = BaseAssetSchema.extend({
  courseId: z.string().trim().min(1, 'Course ID is required'),
}).refine((data) => MimeTypeUtil.isImage(data.mimeType), {
  message: 'Course thumbnail must be an image file',
  path: ['mimeType'],
});

/**
 * DTO for creating a course thumbnail asset
 */
export class CourseThumbnailDto extends createZodDto(CourseThumbnailSchema) {
  readonly type = AssetType.IMAGE;
}
