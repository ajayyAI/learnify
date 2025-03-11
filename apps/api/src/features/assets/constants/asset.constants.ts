/**
 * Constants related to asset management
 */

export const ASSET_CONFIG = {
  UPLOAD_EXPIRY_SECONDS: 3600,
  DOWNLOAD_EXPIRY_SECONDS: 1800,
  MAX_VIDEO_DURATION_SECONDS: 7200,
  MAX_FILE_SIZE_BYTES: 100 * 1024 * 1024,
  PUBLIC_CORS_ORIGIN: "*",
} as const;

/**
 * Log message templates
 */
export const LOG_MESSAGES = {
  CREATE_ASSET: "Creating asset with name: %s",
  UPLOAD_URL_GENERATED: "Generated upload URL for asset: %s",
  ASSET_READY: "Asset %s marked as ready",
  ASSET_ASSOCIATED: "Asset %s associated with %s: %s",
  ASSET_DELETED: "Asset %s deleted",
  ASSET_STATUS_UPDATED: "Asset %s status updated from %s to %s",
  MUX_WEBHOOK_RECEIVED: "Received Mux webhook event: %s",
  MUX_ASSET_READY: "Mux asset ready with playback ID: %s",
  MUX_ASSET_ERROR: "Error processing Mux asset: %s",
  S3_CALLBACK_RECEIVED: "Received S3 callback for asset: %s",
  S3_CALLBACK_PROCESSED: "Processed S3 callback for asset: %s",
  SERVICE_ERROR: "Error in %s: %s",
} as const;

/**
 * Error message templates
 */
export const ERROR_MESSAGES = {
  ASSET_NOT_FOUND: "Asset with ID '%s' not found",
  ENTITY_NOT_FOUND: "%s with ID '%s' not found",
  UPLOAD_URL_GENERATION_FAILED: "Failed to generate upload URL",
  DOWNLOAD_URL_GENERATION_FAILED:
    "Failed to generate download URL for asset: %s",
  ASSET_DELETION_FAILED: "Failed to delete asset: %s",
  MUX_UPLOAD_FAILED: "Failed to create Mux upload: %s",
  ASSOCIATION_FAILED: "Failed to associate asset: %s",
  INVALID_ASSET_STATUS:
    "Asset has invalid status for this operation. Current: %s, Required: %s",
  INVALID_ASSET_TYPE:
    "Asset has invalid type for this operation. Current: %s, Required: %s",
  MAX_ASSET_COUNT_EXCEEDED: "Maximum number of assets reached for %s: %s",
  INVALID_MIME_TYPE: "Invalid MIME type: %s. Allowed types: %s",
  FILE_SIZE_EXCEEDED: "File size %s exceeds maximum allowed size %s",
  UNAUTHORIZED_ACCESS: "User does not have access to this %s",
  INVALID_CALLBACK_DATA: "Invalid callback data received: %s",
  OPERATION_NOT_SUPPORTED: "Operation not supported for asset type: %s",
} as const;

/**
 * Entity-specific asset relations
 */
export const ENTITY_RELATIONS = {
  COURSE: {
    THUMBNAIL: "thumbnail",
    PROMO_VIDEO: "promoVideo",
  },
  LESSON: {
    MEDIA: "mediaAsset",
  },
  USER: {
    AVATAR: "image",
  },
  LESSON_RESOURCE: {
    ASSET: "asset",
  },
} as const;

/**
 * Entity type constants for improved type safety
 */
export const ENTITY_TYPES = {
  COURSE: "course",
  LESSON: "lesson",
  USER: "user",
  LESSON_RESOURCE: "lesson_resource",
} as const;

/**
 * Asset status transitions
 * Defines allowed status transitions to ensure state integrity
 */
export const ASSET_STATUS_TRANSITIONS = {
  PENDING: ["READY", "PROCESSING", "ERROR", "DELETED"],
  PROCESSING: ["READY", "ERROR", "DELETED"],
  READY: ["DELETED"],
  ERROR: ["PENDING", "PROCESSING", "DELETED"],
  DELETED: [],
} as const;

/**
 * Asset status descriptions
 */
export const ASSET_STATUS_DESCRIPTIONS = {
  PENDING: "Asset is pending upload or processing",
  PROCESSING: "Asset is being processed",
  READY: "Asset is ready for use",
  ERROR: "Error occurred during asset processing",
  DELETED: "Asset has been deleted",
} as const;

/**
 * Storage providers
 */
export const STORAGE_PROVIDERS = {
  S3: "s3",
  MUX: "mux",
} as const;
