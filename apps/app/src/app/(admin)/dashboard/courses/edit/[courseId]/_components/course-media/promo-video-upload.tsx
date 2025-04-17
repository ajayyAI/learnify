'use client';

import { useCoursePromoVideoUpload } from '@/hooks/assets';
import { useDeleteAsset } from '@/hooks/assets';
import { useS3Upload } from '@/hooks/upload';
import type { CourseAssetUploadRequest } from '@/services';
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
import { PenLine, Play, X } from 'lucide-react';
import Image from 'next/image';
import { useCallback, useEffect, useMemo, useState } from 'react';

export interface PromoVideoUploadProps {
  /** Course ID for promo video asset */
  courseId: string;
  /** Title used for alt text */
  courseTitle?: string;
  /** Called after upload complete */
  onComplete?: (data: { assetId: string }) => void;
  /** Current video URL if exists */
  currentVideoUrl?: string;
  /** Current video thumbnail URL if exists */
  currentThumbnailUrl?: string;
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
 * Production-ready promo video upload component using design-system FileUpload.
 * Shows existing video if available with a replace option.
 */
export function PromoVideoUpload({
  courseId,
  courseTitle = '',
  className = '',
  disabled = false,
  validationOptions = {},
  onComplete,
  currentVideoUrl,
  currentThumbnailUrl,
}: PromoVideoUploadProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [assetId, setAssetId] = useState<string | null>(null);
  const [showUploader, setShowUploader] = useState<boolean>(!currentVideoUrl);
  const [uploadComplete, setUploadComplete] = useState<boolean>(false);

  const { mutateAsync: uploadPromoVideo, isPending: isUploading } =
    useCoursePromoVideoUpload({
      onSuccess: (data) => {
        // Store the asset ID and notify parent component
        setAssetId(data.assetId);
        if (onComplete) {
          onComplete(data);
        }
      },
    });

  const { uploadToSignedUrl, reset, cancel, uploadState } = useS3Upload();
  const deleteAssetMutation = useDeleteAsset();

  // Update state if currentVideoUrl changes
  useEffect(() => {
    if (currentVideoUrl) {
      setShowUploader(false);
    }
  }, [currentVideoUrl]);

  const defaultValidation = useMemo(
    () => ({
      maxSizeBytes: 1024 * 1024 * 1024, // 1GB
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
        return `File size exceeds ${(defaultValidation.maxSizeBytes / (1024 * 1024)).toFixed(0)} MB`;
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
          const resp = await uploadPromoVideo({
            courseId,
            fileName: file.name,
            mimeType: file.type,
            fileSizeBytes: file.size,
            altText: `Promo video for ${courseTitle}`,
          } as CourseAssetUploadRequest);

          // store assetId for potential cancellation
          setAssetId(resp.assetId);

          // Upload file to S3 using signed URL with progress callbacks
          await uploadToSignedUrl(file, resp.uploadUrl, {
            onProgress: (pct) => onProgress(file, pct),
            onError: (err) => onError(file, err),
            onSuccess: () => {
              // Video upload is complete, server will process it via webhooks
              toast.success(
                'Video uploaded successfully. Processing will continue in the background.'
              );
              setUploadComplete(true);
              setShowUploader(false);
              onSuccess(file);
            },
          });

          reset();
        } catch (err) {
          const error = err instanceof Error ? err : new Error('Upload error');
          onError(file, error);
          toast.error(error.message);
        }
      }
    },
    [courseId, courseTitle, uploadPromoVideo, uploadToSignedUrl, reset]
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

  const handleReplace = useCallback(() => {
    setShowUploader(true);
    setFiles([]);
    setUploadComplete(false);
  }, []);

  // Show existing video with replace option
  if (!showUploader && (currentVideoUrl || uploadComplete)) {
    return (
      <div className={className}>
        <div className="relative mb-4 overflow-hidden rounded-md border">
          {currentVideoUrl ? (
            <div className="aspect-video w-full">
              <video
                className="h-full w-full object-cover"
                controls
                poster={currentThumbnailUrl}
                src={currentVideoUrl}
              >
                <track kind="captions" src="" label="English" />
                Your browser does not support the video tag.
              </video>
            </div>
          ) : (
            <div className="flex aspect-video w-full items-center justify-center bg-muted">
              {currentThumbnailUrl ? (
                <Image
                  alt="Video thumbnail"
                  className="h-full w-full object-cover"
                  height={360}
                  src={currentThumbnailUrl}
                  width={640}
                />
              ) : (
                <div className="flex flex-col items-center gap-2 p-4 text-center">
                  <Play className="h-10 w-10 text-muted-foreground" />
                  <p className="text-muted-foreground text-sm">
                    Video is being processed
                  </p>
                </div>
              )}
            </div>
          )}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity hover:bg-black/50 hover:opacity-100">
            <Button
              className="flex items-center gap-2"
              onClick={handleReplace}
              size="sm"
              variant="secondary"
            >
              <PenLine className="h-4 w-4" />
              Replace
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      <FileUpload
        accept="video/mp4,video/webm,video/quicktime,video/avi"
        className="w-full"
        disabled={disabled || isUploading || uploadState.isUploading}
        maxFiles={1}
        multiple={false}
        onFileReject={handleFileReject}
        onFileValidate={validateFile}
        onUpload={handleUpload}
        onValueChange={handleFilesChange}
        value={files}
      >
        <FileUploadDropzone>
          <div className="flex flex-col items-center gap-1">
            <div className="flex items-center justify-center rounded-full border p-2.5">
              <Play className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="font-medium text-sm">Drag & drop promo video here</p>
            <p className="text-muted-foreground text-xs">
              MP4, WebM, QuickTime or AVI up to 1GB
            </p>
            <FileUploadTrigger asChild>
              <Button className="mt-2 w-fit" size="sm" variant="outline">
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
                  <Button size="icon" variant="destructive">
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
