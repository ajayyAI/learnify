import { BaseAssetSchema } from '@/features/assets/dto/base-asset.dto';
import { MimeTypeUtil } from '@/features/assets/utils/mime-type.util';
import { AssetType } from '@prisma/client';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

/**
 * Schema for course promo video asset creation
 */
const CoursePromoVideoSchema = BaseAssetSchema.extend({
  courseId: z.string().trim().min(1, 'Course ID is required'),
}).refine((data) => MimeTypeUtil.isVideo(data.mimeType), {
  message: 'Course promo must be a video file',
  path: ['mimeType'],
});

/**
 * DTO for creating a course promo video asset
 */
export class CoursePromoVideoDto extends createZodDto(CoursePromoVideoSchema) {
  readonly type = AssetType.VIDEO;
}
