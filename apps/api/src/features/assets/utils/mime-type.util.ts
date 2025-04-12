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
    // Standard document formats
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "text/plain",
    "text/csv", 
    // Additional document formats
    "application/vnd.oasis.opendocument.text",
    "application/vnd.oasis.opendocument.spreadsheet",
    "application/vnd.oasis.opendocument.presentation",
    "application/rtf",
    "text/markdown",
    "application/epub+zip",
    "application/x-iwork-pages-sffpages",
    "application/x-iwork-numbers-sffnumbers",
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
    "image/tiff",
    "image/bmp",
    "image/heic",
    "image/heif",
  ],
  VIDEO: [
    "video/mp4",
    "video/webm",
    "video/quicktime",
    "video/x-msvideo",
    "video/x-ms-wmv",
    "video/mpeg",
    "video/3gpp",
    "video/x-matroska",
    "video/ogg", 
  ],
  AUDIO: [
    "audio/mpeg",
    "audio/wav",
    "audio/ogg",
    "audio/webm",
    "audio/aac",
    "audio/flac",
    "audio/x-m4a",
    "audio/mp4",
  ],
  DOCUMENT: MimeTypePatterns.DOCUMENT, 
  ARCHIVE: [
    "application/zip",
    "application/x-rar-compressed",
    "application/x-7z-compressed",
    "application/gzip",
    "application/x-tar",
  ],
};

export const MimeTypeUtil = {
  /**
   * Determines asset type based on MIME type
   * @param mimeType - The MIME type to check
   * @returns The corresponding AssetType
   */
  getAssetTypeFromMimeType(mimeType: string): AssetType {
    if (!mimeType) {
      return AssetType.OTHER;
    }

    const normalizedMimeType = mimeType.toLowerCase().trim();

    if (this.isImage(normalizedMimeType)) {
      return AssetType.IMAGE;
    }
    if (this.isVideo(normalizedMimeType)) {
      return AssetType.VIDEO;
    }
    if (this.isAudio(normalizedMimeType)) {
      return AssetType.AUDIO;
    }
    if (this.isDocument(normalizedMimeType)) {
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
    if (!mimeType) return false;

    const normalizedMimeType = mimeType.toLowerCase().trim();

    // Check against common image types first for exact match
    if (CommonMimeTypes.IMAGE.includes(normalizedMimeType)) {
      return true;
    }

    // Fall back to pattern matching
    return MimeTypePatterns.IMAGE.test(normalizedMimeType);
  },

  /**
   * Validates if a MIME type is a video
   * @param mimeType - The MIME type to check
   * @returns Boolean indicating if the MIME type is a video
   */
  isVideo(mimeType: string): boolean {
    if (!mimeType) return false;

    const normalizedMimeType = mimeType.toLowerCase().trim();

    // Check against common video types first for exact match 
    if (CommonMimeTypes.VIDEO.includes(normalizedMimeType)) {
      return true;
    }

    // Fall back to pattern matching, but exclude audio/video combos that should be considered audio
    return (
      MimeTypePatterns.VIDEO.test(normalizedMimeType) &&
      !normalizedMimeType.includes("audio") 
    );
  },

  /**
   * Validates if a MIME type is a document
   * @param mimeType - The MIME type to check
   * @returns Boolean indicating if the MIME type is a document
   */
  isDocument(mimeType: string): boolean {
    if (!mimeType) return false;

    const normalizedMimeType = mimeType.toLowerCase().trim();

    return MimeTypePatterns.DOCUMENT.includes(normalizedMimeType);
  },

  /**
   * Validates if a MIME type is an audio file
   * @param mimeType - The MIME type to check
   * @returns Boolean indicating if the MIME type is an audio file
   */
  isAudio(mimeType: string): boolean {
    if (!mimeType) return false;

    const normalizedMimeType = mimeType.toLowerCase().trim();

    // Check against common audio types first for exact match
    if (CommonMimeTypes.AUDIO.includes(normalizedMimeType)) {
      return true;
    }

    // Fall back to pattern matching
    return MimeTypePatterns.AUDIO.test(normalizedMimeType);
  },

  /**
   * Gets allowed MIME types for a specific asset type
   * Note: This is used for generating error messages, ensure it's comprehensive.
   * For OTHER, we might return an empty array or a generic message.
   * @param assetType - The asset type
   * @returns Array of allowed MIME types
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
      case AssetType.OTHER:
        return CommonMimeTypes.ARCHIVE;
      default:
        return [];
    }
  },

  /**
   * Checks if a MIME type is an archive.
   * Can be used if specific archive logic is needed later.
   * Currently, archives fall under AssetType.OTHER.
   * @param mimeType - The MIME type to check
   * @returns Boolean indicating if the MIME type is an archive
   */
  isArchive(mimeType: string): boolean {
    if (!mimeType) return false;
    const normalizedMimeType = mimeType.toLowerCase().trim();
    return CommonMimeTypes.ARCHIVE.includes(normalizedMimeType);
  }
};