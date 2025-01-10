import type { AssetStatus, AssetType } from '@/app/actions/course/types';
import type React from 'react';
import type { Control, UseFormSetValue } from 'react-hook-form';
import type { CourseFormValues } from '../../../types';

export type FileType = 'video' | 'image';

export interface MediaProps {
  control: Control<CourseFormValues>;
  setValue: UseFormSetValue<CourseFormValues>;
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
