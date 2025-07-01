/**
 * Constants related to asset management
 */

export const ASSET_CONFIG = {
  UPLOAD_EXPIRY_SECONDS: 3600,
  DOWNLOAD_EXPIRY_SECONDS: 28800, // 8 hours
  MAX_VIDEO_DURATION_SECONDS: 7200,
  MAX_FILE_SIZE_BYTES: 3 * 1024 * 1024 * 1024, // 3GB default
  // Type-specific file size limits
  MAX_FILE_SIZES: {
    VIDEO: 3 * 1024 * 1024 * 1024, // 3GB for videos
    IMAGE: 5 * 1024 * 1024, // 5MB for images
    DOCUMENT: 50 * 1024 * 1024, // 50MB for documents
    AUDIO: 100 * 1024 * 1024, // 100MB for audio
    OTHER: 100 * 1024 * 1024, // 100MB for other types
  },
  PUBLIC_CORS_ORIGIN: '*',
  STALE_PENDING_THRESHOLD_HOURS: 24,
} as const;

/**
 * Log message templates
 */
export const LOG_MESSAGES = {
  CREATE_ASSET: 'Creating asset with name: %s',
  UPLOAD_URL_GENERATED: 'Generated upload URL for asset: %s',
  ASSET_READY: 'Asset %s marked as ready',
  ASSET_ASSOCIATED: 'Asset %s associated with %s: %s',
  ASSET_DELETED: 'Asset %s deleted',
  ASSET_STATUS_UPDATED: 'Asset %s status updated from %s to %s',
  MUX_WEBHOOK_RECEIVED: 'Received Mux webhook event: %s',
  MUX_ASSET_READY: 'Mux asset ready with playback ID: %s',
  MUX_ASSET_ERROR: 'Error processing Mux asset: %s',
  R2_CALLBACK_RECEIVED: 'Received r2 callback for asset: %s',
  R2_CALLBACK_PROCESSED: 'Processed r2 callback for asset: %s',
  SERVICE_ERROR: 'Error in %s: %s',
} as const;

/**
 * Error message templates
 */
export const ERROR_MESSAGES = {
  ASSET_NOT_FOUND: "Asset with ID '%s' not found",
  ENTITY_NOT_FOUND: "%s with ID '%s' not found",
  UPLOAD_URL_GENERATION_FAILED: 'Failed to generate upload URL',
  DOWNLOAD_URL_GENERATION_FAILED:
    'Failed to generate download URL for asset: %s',
  ASSET_DELETION_FAILED: 'Failed to delete asset: %s',
  MUX_UPLOAD_FAILED: 'Failed to create Mux upload: %s',
  ASSOCIATION_FAILED: 'Failed to associate asset: %s',
  INVALID_ASSET_STATUS:
    'Asset has invalid status for this operation. Current: %s, Required: %s',
  INVALID_ASSET_TYPE:
    'Asset has invalid type for this operation. Current: %s, Required: %s',
  MAX_ASSET_COUNT_EXCEEDED: 'Maximum number of assets reached for %s: %s',
  INVALID_MIME_TYPE: 'Invalid MIME type: %s. Allowed types: %s',
  FILE_SIZE_EXCEEDED: 'File size %s exceeds maximum allowed size %s',
  UNAUTHORIZED_ACCESS: 'User does not have access to this %s',
  INVALID_CALLBACK_DATA: 'Invalid callback data received: %s',
  OPERATION_NOT_SUPPORTED: 'Operation not supported for asset type: %s',
} as const;

/**
 * Asset status transitions
 * Defines allowed status transitions to ensure state integrity
 */
export const ASSET_STATUS_TRANSITIONS: Record<string, readonly string[]> = {
  PENDING: ['READY', 'PROCESSING', 'FAILED', 'DELETED'],
  PROCESSING: ['READY', 'FAILED', 'DELETED'],
  READY: ['DELETED'],
  FAILED: ['PENDING', 'PROCESSING', 'DELETED'],
  DELETED: [],
} as const;

/**
 * Asset status descriptions
 */
export const ASSET_STATUS_DESCRIPTIONS = {
  PENDING: 'Asset is pending upload or processing',
  PROCESSING: 'Asset is being processed',
  READY: 'Asset is ready for use',
  FAILED: 'Error occurred during asset processing',
  DELETED: 'Asset has been deleted',
} as const;
