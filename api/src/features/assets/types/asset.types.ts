export type AssetMetadata = Record<string, string | number | boolean>;

/**
 * Result interface for asset upload operations
 */
export interface AssetUploadResult {
  /**
   * ID of the created asset (may be null for external resources)
   */
  assetId: string | null;

  /**
   * ID of the related resource (for lesson resources only)
   */
  resourceId?: string;

  /**
   * URL for uploading the asset to r2 (not applicable for external resources)
   */
  uploadUrl: string | null;

  /**
   * Expiration timestamp for the upload URL
   */
  expiresAt: Date | null;
}

export interface AssetRelationUpdate {
  entityType: 'course' | 'lesson' | 'user' | 'lesson_resource';
  entityId: string;
  relationField:
    | 'thumbnailId'
    | 'promoVideoId'
    | 'mediaAssetId'
    | 'assetId'
    | 'image';
  assetId?: string;
  assetUrl?: string;
}

export interface AssetDownloadResult {
  readonly downloadUrl: string;
  readonly fileName: string;
  readonly mimeType: string;
  readonly fileSizeBytes: number;
  readonly expiresAt: Date;
  readonly requiresAuth?: boolean;
}
