/**
 * Options for generating S3 upload URLs
 */
export interface S3UploadUrlOptions {
  readonly objectKey: string;
  readonly bucketName: string;
  readonly contentType: string;
  readonly contentLength: number;
  readonly expirySeconds?: number;
  readonly metadata?: Record<string, string>;
}

/**
 * Result of S3 upload URL generation
 */
export interface S3UploadUrlResult {
  readonly url: string;
  readonly expiresAt: Date;
  readonly bucketName: string;
  readonly objectKey: string;
}

/**
 * Options for generating S3 download URLs
 */
export interface S3DownloadUrlOptions {
  readonly objectKey: string;
  readonly bucketName: string;
  readonly fileName?: string;
  readonly expirySeconds?: number;
}

/**
 * Result of S3 download URL generation
 */
export interface S3DownloadUrlResult {
  readonly url: string;
  readonly expiresAt: Date;
}

/**
 * Result interface for S3 event processing
 */
export interface ProcessingResult {
  success: boolean;
  message: string;
  assetId?: string;
  error?: Error;
}

export interface S3MultipartUploadOptions {
  objectKey: string;
  bucketName: string;
  contentType?: string;
  metadata?: Record<string, string>;
}

export interface S3MultipartUploadInitResult {
  uploadId: string;
  bucketName: string;
  objectKey: string;
  partSize: number;
  maxParts: number;
}

export interface S3MultipartPartSigningOptions {
  uploadId: string;
  bucketName: string;
  objectKey: string;
  partNumbers: number[];
  expirySeconds?: number;
}

export interface S3MultipartPartSigningResult {
  signedUrls: { [partNumber: number]: string };
  expiresAt: Date;
}

export interface S3MultipartCompletionPart {
  ETag: string;
  PartNumber: number;
}

export interface CloudFrontSignedUrlOptions {
  readonly objectKey: string;
  readonly fileName?: string;
  readonly expirySeconds?: number;
}

export interface CloudFrontSignedUrlResult {
  readonly signedUrl: string;
  readonly expiresAt: Date;
}
