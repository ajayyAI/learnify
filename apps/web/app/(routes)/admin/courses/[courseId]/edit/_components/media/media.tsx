import {
  completeUpload,
  getUploadUrl,
} from '@/app/(server)/actions/course/upload-media';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@learnify/design-system/components/ui/form';
import { toast } from '@learnify/design-system/components/ui/sonner';
import {
  ACCEPTED_IMAGE_TYPES,
  ACCEPTED_VIDEO_TYPES,
  MAX_FILE_SIZE,
  type SupportedFileType,
} from '@learnify/types';
import { ImageIcon, Video } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import type React from 'react';
import { AssetPreview } from './asset-preview';
import { DropZone } from './dropzone';
import type { MediaProps, UploadProgress as ProgressType } from './types';
import { UploadButton } from './upload-button';
import { UploadProgress } from './upload-progress';

export function Media({ control, setValue }: MediaProps) {
  const [thumbnailProgress, setThumbnailProgress] = useState<ProgressType>({
    progress: 0,
    status: 'idle',
  });
  const [videoProgress, setVideoProgress] = useState<ProgressType>({
    progress: 0,
    status: 'idle',
  });

  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const lastThumbnailFile = useRef<File | null>(null);
  const lastVideoFile = useRef<File | null>(null);

  const handleFileUpload = async (
    file: File,
    fileType: 'video' | 'image',
    setProgress: (progress: ProgressType) => void,
    onComplete: (assetId: string | undefined) => void
    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  ) => {
    try {
      setProgress({ progress: 0, status: 'uploading' });

      const uploadUrlResponse = await getUploadUrl({
        filename: file.name,
        contentType: file.type as SupportedFileType,
        fileSize: file.size,
        type: fileType.toUpperCase() as 'VIDEO' | 'IMAGE',
        purpose: fileType === 'video' ? 'COURSE_PREVIEW' : 'COURSE_THUMBNAIL',
      });

      if (!uploadUrlResponse.success || !uploadUrlResponse.data) {
        const error =
          uploadUrlResponse.error?.errors?.[0].message ||
          uploadUrlResponse.error?.message ||
          'Failed to get upload URL';

        toast.error('Upload failed', { description: error });
        setProgress({
          progress: 0,
          status: 'error',
          error,
        });
        return;
      }

      const { url, assetId } = uploadUrlResponse.data;
      const xhr = new XMLHttpRequest();

      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable) {
          const progress = Math.round((event.loaded / event.total) * 100);
          setProgress({ progress, status: 'uploading' });
        }
      });

      await new Promise<void>((resolve, reject) => {
        xhr.addEventListener('load', () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve();
          } else {
            reject(new Error(`Upload failed with status ${xhr.status}`));
          }
        });
        xhr.addEventListener('error', () =>
          reject(new Error('Network error occurred'))
        );
        xhr.open('PUT', url);
        xhr.setRequestHeader('Content-Type', file.type);
        xhr.send(file);
      });

      const completeResponse = await completeUpload(assetId);
      if (!completeResponse.success) {
        const error =
          completeResponse.error?.errors?.[0].message ||
          completeResponse.error?.message ||
          'Failed to complete upload';

        toast.error('Upload failed', { description: error });
        setProgress({
          progress: 0,
          status: 'error',
          error,
        });
        return;
      }

      if (fileType === 'image') {
        lastThumbnailFile.current = null;
      } else {
        lastVideoFile.current = null;
      }

      setProgress({ progress: 100, status: 'completed' });
      toast.success('Upload complete', {
        description: `${fileType === 'video' ? 'Video' : 'Thumbnail'} uploaded successfully`,
      });
      onComplete(completeResponse.data?.assetId);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'An unexpected error occurred';
      setProgress({
        progress: 0,
        status: 'error',
        error: message,
      });
      toast.error('Upload failed', { description: message });
      onComplete(undefined);
    }
  };

  const handleThumbnailChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    lastThumbnailFile.current = file;
    await handleFileUpload(file, 'image', setThumbnailProgress, (assetId) => {
      if (assetId) {
        setValue('thumbnailId', assetId, { shouldValidate: true });
      }
    });
  };

  const handleVideoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    lastVideoFile.current = file;
    await handleFileUpload(file, 'video', setVideoProgress, (assetId) => {
      if (assetId) {
        setValue('previewVideoId', assetId, { shouldValidate: true });
      }
    });
  };

  const handleThumbnailError = useCallback(() => {
    setValue('thumbnailId', '', { shouldValidate: true });
    setThumbnailProgress({ progress: 0, status: 'idle' });
    lastThumbnailFile.current = null;
    if (thumbnailInputRef.current) {
      thumbnailInputRef.current.value = '';
    }
  }, [setValue]);

  const handleVideoError = useCallback(() => {
    setValue('previewVideoId', '', { shouldValidate: true });
    setVideoProgress({ progress: 0, status: 'idle' });
    lastVideoFile.current = null;
    if (videoInputRef.current) {
      videoInputRef.current.value = '';
    }
  }, [setValue]);

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <FormField
        control={control}
        name="thumbnailId"
        render={({ field }) => (
          <FormItem className="space-y-4">
            <FormLabel className="flex items-center gap-2">
              Course Thumbnail
              <span className="text-muted-foreground text-xs">
                (Max {MAX_FILE_SIZE.image / (1024 * 1024)}MB)
              </span>
            </FormLabel>
            <FormControl>
              <DropZone
                type="image"
                onFileDrop={(file) => {
                  lastThumbnailFile.current = file;
                  handleFileUpload(
                    file,
                    'image',
                    setThumbnailProgress,
                    (assetId) => {
                      if (assetId) {
                        setValue('thumbnailId', assetId, {
                          shouldValidate: true,
                        });
                      }
                    }
                  );
                }}
                disabled={thumbnailProgress.status === 'uploading'}
              >
                <div className="space-y-3 p-3">
                  <UploadButton
                    type="image"
                    field={{ value: field.value || undefined }}
                    isUploading={thumbnailProgress.status === 'uploading'}
                    onClick={() => thumbnailInputRef.current?.click()}
                    onClear={handleThumbnailError}
                  />
                  <input
                    ref={thumbnailInputRef}
                    type="file"
                    accept={ACCEPTED_IMAGE_TYPES.join(',')}
                    className="hidden"
                    onChange={handleThumbnailChange}
                  />
                  <UploadProgress
                    progress={thumbnailProgress}
                    onRetry={() =>
                      lastThumbnailFile.current &&
                      handleFileUpload(
                        lastThumbnailFile.current,
                        'image',
                        setThumbnailProgress,
                        (assetId) => {
                          if (assetId) {
                            setValue('thumbnailId', assetId, {
                              shouldValidate: true,
                            });
                          }
                        }
                      )
                    }
                  />
                  {!field.value && !thumbnailProgress.status && (
                    <div className="flex flex-col items-center justify-center py-4 text-muted-foreground text-sm">
                      <ImageIcon className="mb-2 h-8 w-8" />
                      <p>Drag and drop your thumbnail here</p>
                      <p className="text-xs">or click to browse</p>
                    </div>
                  )}
                  <AssetPreview
                    assetId={field.value || undefined}
                    type="image"
                    onError={handleThumbnailError}
                  />
                </div>
              </DropZone>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="previewVideoId"
        render={({ field }) => (
          <FormItem className="space-y-4">
            <FormLabel className="flex items-center gap-2">
              Preview Video
              <span className="text-muted-foreground text-xs">
                (Max {MAX_FILE_SIZE.video / (1024 * 1024)}MB)
              </span>
            </FormLabel>
            <FormControl>
              <DropZone
                type="video"
                onFileDrop={(file) => {
                  lastVideoFile.current = file;
                  handleFileUpload(
                    file,
                    'video',
                    setVideoProgress,
                    (assetId) => {
                      if (assetId) {
                        setValue('previewVideoId', assetId, {
                          shouldValidate: true,
                        });
                      }
                    }
                  );
                }}
                disabled={videoProgress.status === 'uploading'}
              >
                <div className="space-y-3 p-3">
                  <UploadButton
                    type="video"
                    field={{ value: field.value || undefined }}
                    isUploading={videoProgress.status === 'uploading'}
                    onClick={() => videoInputRef.current?.click()}
                    onClear={handleVideoError}
                  />
                  <input
                    ref={videoInputRef}
                    type="file"
                    accept={ACCEPTED_VIDEO_TYPES.join(',')}
                    className="hidden"
                    onChange={handleVideoChange}
                  />
                  <UploadProgress
                    progress={videoProgress}
                    onRetry={() =>
                      lastVideoFile.current &&
                      handleFileUpload(
                        lastVideoFile.current,
                        'video',
                        setVideoProgress,
                        (assetId) => {
                          if (assetId) {
                            setValue('previewVideoId', assetId, {
                              shouldValidate: true,
                            });
                          }
                        }
                      )
                    }
                  />
                  {!field.value && !videoProgress.status && (
                    <div className="flex flex-col items-center justify-center py-4 text-muted-foreground text-sm">
                      <Video className="mb-2 h-8 w-8" />
                      <p>Drag and drop your video here</p>
                      <p className="text-xs">or click to browse</p>
                    </div>
                  )}
                  <AssetPreview
                    assetId={field.value || undefined}
                    type="video"
                    onError={handleVideoError}
                  />
                </div>
              </DropZone>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}
