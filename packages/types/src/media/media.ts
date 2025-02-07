// MIME Types
export const SUPPORTED_FILE_TYPES = [
  'video/mp4',
  'video/webm',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
] as const;

export type SupportedFileType = (typeof SUPPORTED_FILE_TYPES)[number];

// File Extensions
export const VALID_FILE_EXTENSIONS = [
  'jpg',
  'jpeg',
  'png',
  'webp',
  'gif',
  'mp4',
  'webm',
  'pdf',
  'doc',
  'docx',
] as const;

export type ValidFileExtension = (typeof VALID_FILE_EXTENSIONS)[number];

// Asset Types
export const AssetType = {
  IMAGE: 'IMAGE',
  VIDEO: 'VIDEO',
  DOCUMENT: 'DOCUMENT',
  AUDIO: 'AUDIO',
  OTHER: 'OTHER',
} as const;

export type AssetType = (typeof AssetType)[keyof typeof AssetType];

export const AssetStatus = {
  PENDING: 'PENDING',
  PROCESSING: 'PROCESSING',
  READY: 'READY',
  FAILED: 'FAILED',
} as const;

export type AssetStatus = (typeof AssetStatus)[keyof typeof AssetStatus];

export const AssetPurpose = {
  COURSE_PREVIEW: 'COURSE_PREVIEW',
  COURSE_THUMBNAIL: 'COURSE_THUMBNAIL',
  COURSE_CHAPTER: 'COURSE_CHAPTER',
  USER_AVATAR: 'USER_AVATAR',
  USER_CONTENT: 'USER_CONTENT',
  COURSE_DOCUMENT: 'COURSE_DOCUMENT',
} as const;

export type AssetPurpose = (typeof AssetPurpose)[keyof typeof AssetPurpose];

// Basic Types
export type FileType = 'video' | 'image' | 'document';

// Validation Rules
export interface FileValidationRules {
  maxSize: number;
  acceptedTypes: SupportedFileType[];
  acceptedExtensions: ValidFileExtension[];
}

export const FILE_VALIDATION_RULES: Record<AssetPurpose, FileValidationRules> =
  {
    COURSE_THUMBNAIL: {
      maxSize: 5 * 1024 * 1024, // 5MB
      acceptedTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
      acceptedExtensions: ['jpg', 'jpeg', 'png', 'webp'],
    },
    COURSE_PREVIEW: {
      maxSize: 100 * 1024 * 1024, // 100MB
      acceptedTypes: ['video/mp4', 'video/webm'],
      acceptedExtensions: ['mp4', 'webm'],
    },
    COURSE_CHAPTER: {
      maxSize: 500 * 1024 * 1024, // 500MB
      acceptedTypes: ['video/mp4', 'video/webm'],
      acceptedExtensions: ['mp4', 'webm'],
    },
    COURSE_DOCUMENT: {
      maxSize: 50 * 1024 * 1024, // 50MB
      acceptedTypes: [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ],
      acceptedExtensions: ['pdf', 'doc', 'docx'],
    },
    USER_AVATAR: {
      maxSize: 2 * 1024 * 1024, // 2MB
      acceptedTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
      acceptedExtensions: ['jpg', 'jpeg', 'png', 'webp'],
    },
    USER_CONTENT: {
      maxSize: 10 * 1024 * 1024, // 10MB
      acceptedTypes: [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/webp',
        'image/gif',
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ],
      acceptedExtensions: [
        'jpg',
        'jpeg',
        'png',
        'webp',
        'gif',
        'pdf',
        'doc',
        'docx',
      ],
    },
  } as const;

// DTOs and Response Types
export interface UploadRequestDto {
  filename: string;
  contentType: SupportedFileType;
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

export interface AssetUrlState {
  url: string;
  isLoading: boolean;
  error: string | null;
  isProcessing: boolean;
  tokens?: MuxTokens;
}

export interface AssetUrlResponseDto {
  url: string;
  status: AssetStatus;
  type: AssetType;
  tokens?: MuxTokens;
}

// Mux Types
export interface MuxTokenResponse {
  token: string;
  exp: number;
}

export interface MuxTokens {
  playback: MuxTokenResponse;
  thumbnail: MuxTokenResponse;
}

// Frontend Types
export interface UploadProgress {
  progress: number;
  status: 'idle' | 'uploading' | 'completed' | 'error';
  error?: string;
}

export interface AssetCache {
  [key: string]: {
    url: string;
    timestamp: number;
    type: FileType;
    status: AssetStatus;
  };
}

// Constants
export const MAX_FILE_SIZE = {
  image: 5 * 1024 * 1024, // 5MB
  video: 500 * 1024 * 1024, // 500MB
  document: 10 * 1024 * 1024, // 10MB
} as const;

export const ACCEPTED_IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
];
export const ACCEPTED_VIDEO_TYPES = ['video/mp4', 'video/webm'];
export const ACCEPTED_DOCUMENT_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export const UPLOAD_MESSAGES = {
  UPLOADING: 'Uploading...',
  COMPLETE: 'Upload complete',
  SIZE_ERROR: (type: string) =>
    `File too large. Maximum size: ${MAX_FILE_SIZE[type as keyof typeof MAX_FILE_SIZE] / (1024 * 1024)}MB`,
  TYPE_ERROR: (types: string[]) =>
    `Invalid file type. Accepted types: ${types.join(', ')}`,
} as const;

// Cache duration in milliseconds
export const CACHE_DURATION = 5 * 60 * 1000;
