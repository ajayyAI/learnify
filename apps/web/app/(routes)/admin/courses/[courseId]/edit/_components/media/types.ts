import {
  ACCEPTED_IMAGE_TYPES,
  ACCEPTED_VIDEO_TYPES,
  type AssetStatus,
  type AssetType,
  type FileType,
  MAX_FILE_SIZE,
  UPLOAD_MESSAGES,
} from '@learnify/types/src';
import type * as React from 'react';
import type { Control, UseFormSetValue } from 'react-hook-form';
import type { EditCourseFormValues } from '../../schema';

export interface MediaProps {
  control: Control<EditCourseFormValues>;
  setValue: UseFormSetValue<EditCourseFormValues>;
}

export interface AssetPreviewProps {
  assetId?: string;
  type: FileType;
  onError?: () => void;
  className?: string;
}

export interface AssetCache {
  [key: string]: {
    url: string;
    timestamp: number;
    status: AssetStatus;
    type: AssetType;
  };
}

export interface DropZoneProps {
  type: FileType;
  onFileDrop: (file: File) => void;
  disabled?: boolean;
  children: React.ReactNode;
}

export interface UploadButtonProps {
  type: FileType;
  field: { value: string | undefined };
  isUploading: boolean;
  onClick: () => void;
  onClear: () => void;
  disabled?: boolean;
}

export interface FileValidation {
  type: FileType;
  maxSize: number;
  acceptedTypes: string[];
}

export interface UploadProgress {
  progress: number;
  status: 'idle' | 'uploading' | 'completed' | 'error';
  error?: string;
}

export const FILE_VALIDATIONS: Record<FileType, FileValidation> = {
  video: {
    type: 'video',
    maxSize: MAX_FILE_SIZE.video,
    acceptedTypes: ACCEPTED_VIDEO_TYPES,
  },
  image: {
    type: 'image',
    maxSize: MAX_FILE_SIZE.image,
    acceptedTypes: ACCEPTED_IMAGE_TYPES,
  },
};

export function validateFile(
  file: File,
  validation: FileValidation
): string | null {
  if (!validation.acceptedTypes.includes(file.type)) {
    return UPLOAD_MESSAGES.TYPE_ERROR(validation.acceptedTypes);
  }
  if (file.size > validation.maxSize) {
    return UPLOAD_MESSAGES.SIZE_ERROR(validation.type);
  }
  return null;
}
