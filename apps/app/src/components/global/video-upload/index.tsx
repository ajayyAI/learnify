'use client';

import { useVideoUploadProcess } from '@/hooks/assets';
import { useDeleteAsset } from '@/hooks/assets';
import { useS3Upload } from '@/hooks/upload';
import type { VideoUploadRequest } from '@/services';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  FileUpload,
  FileUploadDropzone,
  FileUploadItem,
  FileUploadItemDelete,
  FileUploadItemMetadata,
  FileUploadItemPreview,
  FileUploadItemProgress,
  FileUploadList,
  FileUploadTrigger,
} from '@learnify/design-system/components/ui/file-upload';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { Play, X } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';

export interface VideoUploadProps {
  /** Lesson ID for video asset */
  lessonId: string;
  /** Title used for alt text */
  lessonTitle?: string;
  /** Called after upload and confirm complete */
  onComplete?: (data: { assetId: string; durationSeconds?: number }) => void;
  /** Container CSS class */
  className?: string;
  /** Disable interaction */
  disabled?: boolean;
  /** Custom validation rules */
  validationOptions?: {
    maxSizeBytes?: number;
    allowedTypes?: string[];
    customValidator?: (file: File) => { valid: boolean; message?: string };
  };
}

/**
 * Production-ready video upload component using design-system FileUpload.
 */
export function VideoUpload({
  lessonId,
  lessonTitle = '',
  onComplete,
  className = '',
  disabled = false,
  validationOptions = {},
}: VideoUploadProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [assetId, setAssetId] = useState<string | null>(null);
  const { uploadVideo, isUploading } = useVideoUploadProcess();
  const { uploadToSignedUrl, reset, cancel, uploadState } = useS3Upload();
  const deleteAssetMutation = useDeleteAsset();

  const defaultValidation = useMemo(
    () => ({
      maxSizeBytes: 3 * 1024 * 1024 * 1024,
      allowedTypes: ['video/mp4', 'video/webm', 'video/quicktime', 'video/avi'],
      ...validationOptions,
    }),
    [validationOptions]
  );

  const validateFile = useCallback(
    (file: File): string | null => {
      if (
        defaultValidation.maxSizeBytes &&
        file.size > defaultValidation.maxSizeBytes
      ) {
        return `File size exceeds ${(defaultValidation.maxSizeBytes / (1024 * 1024)).toFixed(2)} MB`;
      }
      if (
        defaultValidation.allowedTypes &&
        !defaultValidation.allowedTypes.includes(file.type)
      ) {
        return `File type ${file.type} is not allowed`;
      }
      if (defaultValidation.customValidator) {
        const { valid, message } = defaultValidation.customValidator(file);
        if (!valid) {
          return message ?? 'Invalid file';
        }
      }
      return null;
    },
    [defaultValidation]
  );

  const handleUpload = useCallback(
    async (
      uploadFiles: File[],
      {
        onProgress,
        onSuccess,
        onError,
      }: {
        onProgress: (file: File, progress: number) => void;
        onSuccess: (file: File) => void;
        onError: (file: File, error: Error) => void;
      }
    ) => {
      for (const file of uploadFiles) {
        try {
          const resp = await uploadVideo({
            lessonId,
            fileName: file.name,
            mimeType: file.type,
            fileSizeBytes: file.size,
            altText: `Video for ${lessonTitle}`,
          } as VideoUploadRequest);
          // store assetId for potential cancellation
          setAssetId(resp.assetId);
          // Upload file to S3 using signed URL with progress callbacks
          await uploadToSignedUrl(file, resp.uploadUrl, {
            onProgress: (pct) => onProgress(file, pct),
            onError: (err) => onError(file, err),
            onSuccess: () => onSuccess(file),
          });
          // trigger completion so parent shows video view
          onComplete?.({ assetId: resp.assetId });
          reset();
        } catch (err) {
          const error = err instanceof Error ? err : new Error('Upload error');
          onError(file, error);
          toast.error(error.message);
        }
      }
    },
    [lessonId, lessonTitle, uploadVideo, uploadToSignedUrl, reset, onComplete]
  );

  const handleFileReject = useCallback((_file: File, message: string) => {
    toast.error(message);
  }, []);

  const handleFilesChange = useCallback(
    (newFiles: File[]) => {
      if (newFiles.length < files.length && assetId) {
        // abort and reset upload
        cancel();
        reset();
        // delete asset record
        deleteAssetMutation.mutate(assetId);
        setAssetId(null);
      }
      setFiles(newFiles);
    },
    [files.length, assetId, cancel, reset, deleteAssetMutation]
  );

  return (
    <div className={className}>
      <FileUpload
        value={files}
        onValueChange={handleFilesChange}
        onUpload={handleUpload}
        onFileReject={handleFileReject}
        onFileValidate={validateFile}
        accept="video/mp4,video/webm,video/quicktime,video/avi"
        maxFiles={1}
        multiple={false}
        disabled={disabled || isUploading || uploadState.isUploading}
        className="w-full"
      >
        <FileUploadDropzone>
          <div className="flex flex-col items-center gap-1">
            <div className="flex items-center justify-center rounded-full border p-2.5">
              <Play className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="font-medium text-sm">Drag & drop video here</p>
            <p className="text-muted-foreground text-xs">Or click to browse</p>
            <FileUploadTrigger asChild>
              <Button variant="outline" size="sm" className="mt-2 w-fit">
                Browse files
              </Button>
            </FileUploadTrigger>
          </div>
        </FileUploadDropzone>
        <FileUploadList>
          {files.map((file, idx) => (
            <FileUploadItem key={idx} value={file}>
              <div className="flex w-full items-center gap-2">
                <FileUploadItemPreview />
                <FileUploadItemMetadata />
                <FileUploadItemDelete asChild>
                  <Button variant="destructive" size="icon">
                    <X />
                  </Button>
                </FileUploadItemDelete>
              </div>
              <FileUploadItemProgress />
            </FileUploadItem>
          ))}
        </FileUploadList>
      </FileUpload>
    </div>
  );
}
