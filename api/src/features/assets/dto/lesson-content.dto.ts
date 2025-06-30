import { BaseAssetSchema } from '@/features/assets/dto/base-asset.dto';
import { MimeTypeUtil } from '@/features/assets/utils/mime-type.util';
import { AssetType } from '@prisma/client';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

/**
 * Schema for lesson content asset creation
 */
const LessonContentSchema = BaseAssetSchema.extend({
  lessonId: z.string().trim().min(1, 'Lesson ID is required'),
});

/**
 * DTO for creating a lesson video asset
 */
export class LessonVideoDto extends createZodDto(
  LessonContentSchema.refine((data) => MimeTypeUtil.isVideo(data.mimeType), {
    message: 'Lesson content must be a video file',
    path: ['mimeType'],
  }),
) {
  readonly type = AssetType.VIDEO;
}

/**
 * DTO for creating a lesson document asset
 */
export class LessonDocumentDto extends createZodDto(
  LessonContentSchema.refine((data) => MimeTypeUtil.isDocument(data.mimeType), {
    message: 'Lesson content must be a document file (PDF or Word)',
    path: ['mimeType'],
  }),
) {
  readonly type = AssetType.DOCUMENT;
}
