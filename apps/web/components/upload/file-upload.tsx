import {
  completeUpload,
  getUploadUrl,
} from '@/app/(server)/actions/course/upload-media';
import { Button } from '@learnify/design-system/components/ui/button';
import { Progress } from '@learnify/design-system/components/ui/progress';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { cn } from '@learnify/design-system/lib/utils';
import type { SupportedFileType } from '@learnify/types';
import { FileText, ImageIcon, Upload, Video, X } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { AssetPreview } from './asset-preview';
import { DropZone } from './dropzone';
import type { FileUploadProps, UploadProgress } from './types';

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
export function FileUpload({
  onUploadComplete,
  onUploadError,
  onUploadProgress,
  validationRules,
  purpose,
  type,
  assetId,
  disabled,
  className,
}: FileUploadProps) {
  const [uploadProgress, setUploadProgress] = useState<UploadProgress>({
    progress: 0,
    status: 'idle',
  });
  const [currentAssetId, setCurrentAssetId] = useState<string | undefined>(
    assetId
  );
  const [showUploader, setShowUploader] = useState(!assetId);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastFileRef = useRef<File | null>(null);

  const getVideoDuration = useCallback((file: File): Promise<number> => {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith('video/')) {
        reject(new Error('Not a video file'));
        return;
      }

      const video = document.createElement('video');
      video.preload = 'metadata';

      video.onloadedmetadata = () => {
        URL.revokeObjectURL(video.src);
        resolve(video.duration);
      };

      video.onerror = () => {
        URL.revokeObjectURL(video.src);
        reject(new Error('Error loading video metadata'));
      };

      video.src = URL.createObjectURL(file);
    });
  }, []);

  const updateProgress = useCallback(
    (progress: UploadProgress) => {
      setUploadProgress(progress);
      onUploadProgress?.(progress);
    },
    [onUploadProgress]
  );

  const handleUpload = useCallback(
    async (file: File) => {
      try {
        updateProgress({ progress: 0, status: 'uploading' });

        let duration: number | null = null;
        // Get video duration if it's a video file
        if (type === 'video') {
          try {
            duration = await getVideoDuration(file);
          } catch (error) {
            // biome-ignore lint/suspicious/noConsole: <explanation>
            console.warn('Could not get video duration:', error);
          }
        }

        const uploadUrlResponse = await getUploadUrl({
          filename: file.name,
          contentType: file.type as SupportedFileType,
          fileSize: file.size,
          type: type.toUpperCase() as 'VIDEO' | 'IMAGE' | 'DOCUMENT',
          purpose,
        });

        if (!uploadUrlResponse.success || !uploadUrlResponse.data) {
          const error =
            uploadUrlResponse.error?.errors?.[0].message ||
            uploadUrlResponse.error?.message ||
            'Failed to get upload URL';

          toast.error('Upload failed', { description: error });
          updateProgress({ progress: 0, status: 'error', error });
          onUploadError?.(error);
          return;
        }

        const { url: uploadUrl, assetId: uploadAssetId } =
          uploadUrlResponse.data;

        // Upload file with progress tracking
        const xhr = new XMLHttpRequest();
        xhr.upload.addEventListener('progress', (event) => {
          if (event.lengthComputable) {
            const progress = Math.round((event.loaded * 100) / event.total);
            updateProgress({ progress, status: 'uploading' });
            toast.loading('Uploading...', {
              id: 'upload-progress',
              description: `${progress}% complete`,
            });
          }
        });

        await new Promise<void>((resolve, reject) => {
          xhr.open('PUT', uploadUrl);
          xhr.setRequestHeader('Content-Type', file.type);

          // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
          xhr.onload = async () => {
            if (xhr.status === 200) {
              try {
                const completeResponse = await completeUpload(uploadAssetId);
                if (!completeResponse.success) {
                  const error =
                    completeResponse.error?.errors?.[0].message ||
                    completeResponse.error?.message ||
                    'Failed to complete upload';
                  throw new Error(error);
                }
                updateProgress({ progress: 100, status: 'completed' });
                toast.success('Upload complete', { id: 'upload-progress' });
                setCurrentAssetId(uploadAssetId);
                setShowUploader(false);
                onUploadComplete(uploadAssetId, {
                  duration: duration ?? undefined,
                });
                resolve();
              } catch (error) {
                reject(error);
              }
            } else {
              reject(new Error(`Upload failed with status ${xhr.status}`));
            }
          };

          xhr.onerror = () => reject(new Error('Network error occurred'));
          xhr.send(file);
        });
      } catch (error) {
        const errorMessage =
          error instanceof Error
            ? error.message
            : 'An unexpected error occurred';
        updateProgress({ progress: 0, status: 'error', error: errorMessage });
        toast.error('Upload failed', {
          id: 'upload-progress',
          description: errorMessage,
        });
        onUploadError?.(errorMessage);
      }
    },
    [
      onUploadComplete,
      onUploadError,
      updateProgress,
      purpose,
      type,
      getVideoDuration,
    ]
  );

  const handleFileChange = useCallback(
    async (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      lastFileRef.current = file;
      await handleUpload(file);
    },
    [handleUpload]
  );

  const handleError = useCallback(() => {
    setUploadProgress({ progress: 0, status: 'idle' });
    setCurrentAssetId(undefined);
    setShowUploader(true);
    lastFileRef.current = null;
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onUploadError?.('Failed to load media');
  }, [onUploadError]);

  const handleRetry = useCallback(() => {
    if (lastFileRef.current) {
      handleUpload(lastFileRef.current);
    }
  }, [handleUpload]);

  const handleClear = useCallback(() => {
    setCurrentAssetId(undefined);
    setShowUploader(true);
    setUploadProgress({ progress: 0, status: 'idle' });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onUploadError?.('');
  }, [onUploadError]);

  return (
    <div className="space-y-4">
      <DropZone
        onFileDrop={handleUpload}
        disabled={disabled || uploadProgress.status === 'uploading'}
        validationRules={validationRules}
        type={type}
        className={className}
      >
        <div className="space-y-3 p-3">
          {showUploader && (
            <>
              <Button
                type="button"
                variant="ghost"
                disabled={disabled || uploadProgress.status === 'uploading'}
                onClick={() => fileInputRef.current?.click()}
                className="w-full"
              >
                <Upload className="mr-2 h-4 w-4" />
                Choose{' '}
                {type === 'video'
                  ? 'Video'
                  : type === 'image'
                    ? 'Image'
                    : 'Document'}
              </Button>

              <input
                ref={fileInputRef}
                type="file"
                accept={validationRules.acceptedTypes.join(',')}
                className="hidden"
                onChange={handleFileChange}
              />

              {!currentAssetId && !uploadProgress.status && (
                <div className="flex flex-col items-center justify-center py-4 text-muted-foreground text-sm">
                  {type === 'video' ? (
                    <Video className="mb-2 h-8 w-8" />
                  ) : type === 'image' ? (
                    <ImageIcon className="mb-2 h-8 w-8" />
                  ) : (
                    <FileText className="mb-2 h-8 w-8" />
                  )}
                  <p>
                    Drag and drop your{' '}
                    {type === 'video'
                      ? 'video'
                      : type === 'image'
                        ? 'image'
                        : 'document'}{' '}
                    here
                  </p>
                  <p className="text-xs">or click to browse</p>
                  <p className="mt-2 text-xs">
                    Max size: {validationRules.maxSize / (1024 * 1024)}MB
                  </p>
                </div>
              )}
            </>
          )}

          {uploadProgress.status !== 'idle' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  {uploadProgress.status === 'uploading'
                    ? 'Uploading...'
                    : uploadProgress.status === 'completed'
                      ? 'Upload complete'
                      : uploadProgress.error}
                </span>
                {uploadProgress.status === 'uploading' && (
                  <span className="font-medium">
                    {uploadProgress.progress}%
                  </span>
                )}
              </div>
              <Progress
                value={uploadProgress.progress}
                className={cn(
                  'h-1.5 transition-colors duration-200',
                  uploadProgress.status === 'completed' && 'bg-green-500'
                )}
              />
              {uploadProgress.status === 'error' && (
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleRetry}
                    className="flex-1"
                  >
                    <Upload className="mr-2 h-4 w-4" />
                    Try Again
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleClear}
                    className="flex-1"
                  >
                    Clear
                  </Button>
                </div>
              )}
            </div>
          )}

          {currentAssetId && (
            <div className="relative">
              <AssetPreview
                assetId={currentAssetId}
                type={type}
                onError={handleError}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClear}
                className="absolute top-2 right-2 bg-background/80 hover:bg-background/90"
              >
                {uploadProgress.status === 'completed' ? (
                  <>
                    Change{' '}
                    {type === 'video'
                      ? 'Video'
                      : type === 'image'
                        ? 'Image'
                        : 'Document'}
                  </>
                ) : (
                  <X className="h-4 w-4" />
                )}
              </Button>
            </div>
          )}
        </div>
      </DropZone>
    </div>
  );
}
