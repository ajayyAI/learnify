import { AssetType } from "@prisma/client";
import { createZodDto } from "nestjs-zod";
import { z } from "zod";
import { BaseAssetSchema } from "./base-asset.dto";

/**
 * Schema for user avatar asset creation
 * Extends the BaseAssetSchema and adds a userId field.
 */
const UserAvatarSchema = BaseAssetSchema.extend({
  userId: z.string().trim().min(1, "User ID is required"),
}).refine((data) => data.mimeType.startsWith("image/"), {
  message: "User avatar must be an image file",
  path: ["mimeType"],
});

/**
 * DTO for creating a user avatar asset
 */
export class UserAvatarDto extends createZodDto(UserAvatarSchema) {
  readonly type = AssetType.IMAGE;
}
