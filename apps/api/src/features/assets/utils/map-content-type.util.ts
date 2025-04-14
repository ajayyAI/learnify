import { AssetType } from "@prisma/client";
import { ResourceContentType } from "@learnify/types";

/**
 * Maps asset type to resource content type
 */
export function mapAssetTypeToContentType(
  assetType: AssetType,
): ResourceContentType {
  switch (assetType) {
    case AssetType.IMAGE:
      return ResourceContentType.IMAGE;
    case AssetType.VIDEO:
      return ResourceContentType.VIDEO;
    case AssetType.DOCUMENT:
      return ResourceContentType.DOCUMENT;
    case AssetType.AUDIO:
      return ResourceContentType.AUDIO;
    default:
      return ResourceContentType.OTHER;
  }
}
