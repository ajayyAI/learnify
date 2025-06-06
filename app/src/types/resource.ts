// Resource types
export enum ResourceType {
  INTERNAL = 'INTERNAL',
  EXTERNAL = 'EXTERNAL',
}

// Resource content types
export enum ResourceContentType {
  DOCUMENT = 'DOCUMENT',
  VIDEO = 'VIDEO',
  IMAGE = 'IMAGE',
  AUDIO = 'AUDIO',
  ARCHIVE = 'ARCHIVE',
  OTHER = 'OTHER',
}

/**
 * Base resource interface
 */
export interface BaseResource {
  id: string;
  title: string;
  resourceType: ResourceType;
}

/**
 * External resource - URL-based
 */
export interface ExternalResource extends BaseResource {
  resourceType: ResourceType.EXTERNAL;
  externalUrl: string;
}

/**
 * Internal resource - file-based
 */
export interface InternalResource extends BaseResource {
  resourceType: ResourceType.INTERNAL;
  assetId: string;
  contentType: ResourceContentType;
  fileName?: string;
  mimeType?: string;
  fileSizeBytes?: number;
}

/**
 * Union type for all resource variations
 */
export type Resource = ExternalResource | InternalResource;

/**
 * Type for resource creation request - external version
 */
export interface CreateExternalResourceRequest {
  lessonId: string;
  title: string;
  externalUrl: string;
}

/**
 * Type for resource creation request - internal version
 */
export interface CreateInternalResourceRequest {
  lessonId: string;
  title: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  altText?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Response type for upload URL requests
 */
export interface UploadUrlResponse {
  assetId: string;
  resourceId: string;
  uploadUrl: string;
  expiresAt: string;
}
