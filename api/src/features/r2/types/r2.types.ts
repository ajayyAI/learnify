/**
 * Options for generating R2 upload URLs
 */
export interface R2UploadUrlOptions {
  readonly objectKey: string;
  readonly bucketName: string;
  readonly contentType: string;
  readonly contentLength: number;
  readonly expirySeconds?: number;
  readonly metadata?: Record<string, string>;
}

/**
 * Result of R2 upload URL generation
 */
export interface R2UploadUrlResult {
  readonly url: string;
  readonly expiresAt: Date;
  readonly bucketName: string;
  readonly objectKey: string;
}

/**
 * R2 Event notification structure (from Cloudflare Queues)
 */
export interface R2EventRecord {
  account: string;
  action:
    | 'PutObject'
    | 'CopyObject'
    | 'CompleteMultipartUpload'
    | 'DeleteObject';
  bucket: string;
  object: {
    key: string;
    size?: number;
    eTag?: string;
  };
  eventTime: string;
  copySource?: {
    bucket: string;
    object: string;
  };
}

/**
 * R2 Queue message structure
 */
export interface R2QueueMessage {
  body: R2EventRecord;
  attempts: number;
  id: string;
  timestamp: Date;
}

/**
 * Result interface for R2 event processing
 */
export interface R2ProcessingResult {
  success: boolean;
  message: string;
  assetId?: string;
  error?: Error;
}

/**
 * Options for generating download URLs
 */
export interface R2DownloadOptions {
  readonly objectKey: string;
  readonly bucketName: string;
  readonly fileName: string;
  readonly expirySeconds?: number;
}

/**
 * Options for generating view URLs (no download headers)
 */
export interface R2ViewOptions {
  readonly objectKey: string;
  readonly bucketName: string;
  readonly expirySeconds?: number;
}

/**
 * Object metadata from R2
 */
export interface R2ObjectMetadata {
  contentLength: number;
  contentType?: string;
  lastModified?: Date;
  etag?: string;
  metadata: Record<string, string>;
}
