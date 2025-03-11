import { AssetType } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";
import { MimeTypeUtil } from "../utils/mime-type.util";
import { BaseAssetSchema } from "./base-asset.dto";

/**
 * Schema for lesson resource asset creation
 */
const LessonResourceSchema = BaseAssetSchema.extend({
  lessonId: z.string().trim().min(1, "Lesson ID is required"),
  resourceTitle: z
    .string()
    .trim()
    .min(1, "Resource title is required")
    .max(255, "Resource title too long"),
  resourceDisplayOrder: z.number().int().nonnegative().optional(),
});

/**
 * DTO for creating a lesson resource asset
 */
export class LessonResourceDto extends createZodDto(LessonResourceSchema) {
  /**
   * Determines asset type based on MIME type
   */
  get type(): AssetType {
    return MimeTypeUtil.getAssetTypeFromMimeType(this.mimeType);
  }
}
