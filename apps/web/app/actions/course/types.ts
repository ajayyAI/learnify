import type { MuxTokens } from '@/app/(authenticated)/admin/courses/create/components/form-sections/media/hooks/use-asset-url';

// Types
export type AssetType = 'VIDEO' | 'IMAGE';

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

export enum AssetStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  READY = 'READY',
  FAILED = 'FAILED',
}

export interface AssetUrlResponseDto {
  url: string;
  status: AssetStatus;
  type: AssetType;
  tokens?: MuxTokens;
}
