/**
 * Video playback data including URLs and metadata
 */
export interface VideoPlaybackData {
  /** Mux playback ID */
  playbackId: string;

  /** Primary streaming URL (HLS format) */
  streamingUrl: string;

  /** HLS streaming URL */
  hlsUrl: string;

  /** MP4 download URL */
  mp4Url: string;

  /** Thumbnail image URL */
  thumbnailUrl: string;

  /** Mux tokens for playback and thumbnail */
  tokens: MuxTokens;
}

export interface MuxTokens {
  playback: {
    token: string;
  };
  thumbnail: {
    token: string;
  };
}

/**
 * Result returned from creating a Mux direct upload
 */
export interface MuxUploadResult {
  /** Mux-generated upload ID */
  uploadId: string;

  /** URL to use for uploading the file directly to Mux */
  uploadUrl: string;

  /** Expiration date for the upload URL */
  expiresAt: Date;
}

/**
 * Options for creating a direct upload in Mux
 */
export interface MuxUploadOptions {
  /** Filename for the video upload */
  fileName: string;

  /** Our internal asset ID used for tracking in the database */
  assetId: string;

  /** CORS origin for the upload */
  corsOrigin?: string;

  /** Maximum duration allowed for the video in seconds */
  maxDurationSeconds?: number;

  /** Additional metadata to include with the upload */
  passthrough?: Record<string, string>;

  /** Playback policy for the video - 'public' or 'signed' */
  playbackPolicy?: 'public' | 'signed';
}

export const MUX_EVENTS = {
  UPLOAD_ASSET_CREATED: 'video.upload.asset_created',
  ASSET_READY: 'video.asset.ready',
  ASSET_ERRORED: 'video.asset.errored',
  UPLOAD_CANCELLED: 'video.upload.cancelled',
} as const;
