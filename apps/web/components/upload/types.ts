import type { FileType, SupportedFileType } from '@learnify/types';
import type { ReactNode } from 'react';

export interface ValidationRules {
  maxSize: number;
  acceptedTypes: SupportedFileType[];
  acceptedExtensions: string[];
}

export type UploadStatus = 'idle' | 'uploading' | 'completed' | 'error';

export interface UploadProgress {
  progress: number;
  status: UploadStatus;
  error?: string;
}

export type UploadPurpose =
  | 'COURSE_PREVIEW'
  | 'COURSE_THUMBNAIL'
  | 'COURSE_CHAPTER'
  | 'USER_AVATAR'
  | 'USER_CONTENT';

export interface FileUploadProps {
  onUploadComplete: (assetId: string, metadata?: { duration?: number }) => void;
  onUploadError?: (error: string) => void;
  onUploadProgress?: (progress: UploadProgress) => void;
  validationRules: ValidationRules;
  purpose: UploadPurpose;
  type: FileType;
  assetId?: string;
  disabled?: boolean;
  className?: string;
  children?: ReactNode;
}

export interface DropZoneProps {
  onFileDrop: (file: File) => void;
  type: FileType;
  validationRules: ValidationRules;
  disabled?: boolean;
  className?: string;
  children?: ReactNode;
}

export interface AssetPreviewProps {
  assetId?: string;
  type: FileType;
  onError?: () => void;
  className?: string;
}

export interface UploadProgressProps {
  progress: UploadProgress;
  onRetry?: () => void;
  showToast?: boolean;
}
