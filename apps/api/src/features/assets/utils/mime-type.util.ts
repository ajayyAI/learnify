import { AssetType } from "@prisma/client";

/**
 * MIME type pattern constants for validation
 */
export const MimeTypePatterns = {
  // Image formats
  IMAGE: /^image\//,
  // Video formats
  VIDEO: /^video\//,
  // Audio formats
  AUDIO: /^audio\//,
  // Document formats
  DOCUMENT: [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "text/plain",
    "text/csv",
  ],
};

/**
 * Common MIME type examples by category
 */
export const CommonMimeTypes = {
  IMAGE: [
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/svg+xml",
    "image/webp",
  ],
  VIDEO: ["video/mp4", "video/webm", "video/quicktime", "video/x-msvideo"],
  AUDIO: ["audio/mpeg", "audio/wav", "audio/ogg", "audio/webm"],
  DOCUMENT: MimeTypePatterns.DOCUMENT,
};

export const MimeTypeUtil = {
  /**
   * Determines asset type based on MIME type
   * @param mimeType - The MIME type to check
   * @returns The corresponding AssetType
   */
  getAssetTypeFromMimeType(mimeType: string): AssetType {
    if (MimeTypePatterns.IMAGE.test(mimeType)) {
      return AssetType.IMAGE;
    }
    if (MimeTypePatterns.VIDEO.test(mimeType)) {
      return AssetType.VIDEO;
    }
    if (MimeTypePatterns.AUDIO.test(mimeType)) {
      return AssetType.AUDIO;
    }
    if (MimeTypePatterns.DOCUMENT.includes(mimeType)) {
      return AssetType.DOCUMENT;
    }
    return AssetType.OTHER;
  },

  /**
   * Validates if a MIME type is an image
   * @param mimeType - The MIME type to check
   * @returns Boolean indicating if the MIME type is an image
   */
  isImage(mimeType: string): boolean {
    return MimeTypePatterns.IMAGE.test(mimeType);
  },

  /**
   * Validates if a MIME type is a video
   * @param mimeType - The MIME type to check
   * @returns Boolean indicating if the MIME type is a video
   */
  isVideo(mimeType: string): boolean {
    return MimeTypePatterns.VIDEO.test(mimeType);
  },

  /**
   * Validates if a MIME type is a document
   * @param mimeType - The MIME type to check
   * @returns Boolean indicating if the MIME type is a document
   */
  isDocument(mimeType: string): boolean {
    return MimeTypePatterns.DOCUMENT.includes(mimeType);
  },

  /**
   * Validates if a MIME type is an audio file
   * @param mimeType - The MIME type to check
   * @returns Boolean indicating if the MIME type is an audio file
   */
  isAudio(mimeType: string): boolean {
    return MimeTypePatterns.AUDIO.test(mimeType);
  },

  /**
   * Get a list of allowed MIME types for a specific asset type
   * @param assetType - The asset type to get allowed MIME types for
   * @returns Array of allowed MIME type strings or patterns
   */
  getAllowedTypesForAssetType(assetType: AssetType): string[] {
    switch (assetType) {
      case AssetType.IMAGE:
        return CommonMimeTypes.IMAGE;
      case AssetType.VIDEO:
        return CommonMimeTypes.VIDEO;
      case AssetType.AUDIO:
        return CommonMimeTypes.AUDIO;
      case AssetType.DOCUMENT:
        return CommonMimeTypes.DOCUMENT;
      default:
        return [];
    }
  },
};
