// Type definitions for video assets
export interface VideoUploadRequest {
  lessonId: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  altText?: string;
  metadata?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface VideoUploadResponse {
  assetId: string;
  uploadUrl: string;
  expiresAt: string;
}

export interface VideoPlaybackData {
  streamingUrl: string;
  thumbnailUrl?: string;
  playbackId?: string;
  hlsUrl?: string;
  mp4Url?: string;
  tokens?: {
    playback: {
      token: string;
    };
    thumbnail: {
      token: string;
    };
  };
  // Additional properties for content listing
  status?: string;
  duration?: number;
  createdAt?: string;
  fileName?: string;
  lessonId?: string;
}

// Course asset types
export interface CourseAssetUploadRequest {
  courseId: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  altText?: string;
  metadata?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface CourseAssetUploadResponse {
  assetId: string;
  uploadUrl: string;
  expiresAt: string;
}
