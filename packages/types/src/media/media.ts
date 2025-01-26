export const SUPPORTED_FILE_TYPES = [
  'video/mp4',
  'video/webm',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;

export type SupportedFileType = (typeof SUPPORTED_FILE_TYPES)[number];

export const VALID_FILE_EXTENSIONS = [
  'jpg',
  'jpeg',
  'png',
  'webp',
  'gif',
  'mp4',
  'webm',
] as const;
export type ValidFileExtension = (typeof VALID_FILE_EXTENSIONS)[number];

export const MAX_FILE_SIZE = 500 * 1024 * 1024; // 500MB

export interface FileValidationRules {
  maxSize: number;
  acceptedTypes: SupportedFileType[];
  acceptedExtensions: ValidFileExtension[];
}

export const FILE_VALIDATION_RULES: Record<AssetPurpose, FileValidationRules> =
  {
    COURSE_THUMBNAIL: {
      maxSize: 5 * 1024 * 1024, // 5MB
      acceptedTypes: [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/webp',
      ] as SupportedFileType[],
      acceptedExtensions: [
        'jpg',
        'jpeg',
        'png',
        'webp',
      ] as ValidFileExtension[],
    },
    COURSE_PREVIEW: {
      maxSize: 100 * 1024 * 1024, // 100MB
      acceptedTypes: ['video/mp4', 'video/webm'] as SupportedFileType[],
      acceptedExtensions: ['mp4', 'webm'] as ValidFileExtension[],
    },
    COURSE_CHAPTER: {
      maxSize: MAX_FILE_SIZE,
      acceptedTypes: ['video/mp4', 'video/webm'] as SupportedFileType[],
      acceptedExtensions: ['mp4', 'webm'] as ValidFileExtension[],
    },
    USER_AVATAR: {
      maxSize: 2 * 1024 * 1024, // 2MB
      acceptedTypes: [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/webp',
      ] as SupportedFileType[],
      acceptedExtensions: [
        'jpg',
        'jpeg',
        'png',
        'webp',
      ] as ValidFileExtension[],
    },
    USER_CONTENT: {
      maxSize: 10 * 1024 * 1024, // 10MB
      acceptedTypes: [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/webp',
        'image/gif',
      ] as SupportedFileType[],
      acceptedExtensions: [
        'jpg',
        'jpeg',
        'png',
        'webp',
        'gif',
      ] as ValidFileExtension[],
    },
  } as const;

export interface UploadRequestBody {
  filename: string;
  contentType: SupportedFileType;
  fileSize: number;
  type: 'VIDEO' | 'IMAGE';
  purpose: AssetPurpose;
}

// Video Asset Extension
export interface VideoAsset extends Asset {
  muxAssetId: string;
  muxPlaybackId?: string;
  duration: number;
  thumbnailUrl?: string;
  aspectRatio?: string;
}

// Asset Interface
export interface Asset {
  id: string;
  type: AssetType;
  status: AssetStatus;
  url: string;
  bucket: string;
  key: string;
  filename: string;
  mimeType: string;
  size: number;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export enum AssetType {
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO',
  DOCUMENT = 'DOCUMENT',
  AUDIO = 'AUDIO',
  OTHER = 'OTHER',
}

export enum AssetStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  READY = 'READY',
  FAILED = 'FAILED',
}

export type AssetPurpose =
  | 'COURSE_PREVIEW'
  | 'COURSE_THUMBNAIL'
  | 'COURSE_CHAPTER'
  | 'USER_AVATAR'
  | 'USER_CONTENT';

export interface UploadRequestDto {
  filename: string;
  contentType: string;
  fileSize: number;
  type: AssetType;
  purpose: AssetPurpose;
}

export interface UploadResponseDto {
  url: string;
  assetId: string;
}

export interface AssetResponseDto {
  assetId: string;
}

export interface AssetUrlResponseDto {
  url: string;
  status: AssetStatus;
  type: AssetType;
  tokens?: MuxTokens;
}

export interface AssetUrlState {
  url: string;
  isLoading: boolean;
  error: string | null;
  isProcessing: boolean;
  tokens?: MuxTokens;
}

export interface MuxTokenResponse {
  token: string;
  exp: number;
}

export interface MuxTokens {
  playback: MuxTokenResponse;
  thumbnail: MuxTokenResponse;
}
