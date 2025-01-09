'use client';

import {
  completeUpload,
  getAssetUrl,
  getUploadUrl,
} from '@/app/actions/course/upload-media';
import MuxPlayer from '@mux/mux-player-react';
import { AspectRatio } from '@learnify/design-system/components/ui/aspect-ratio';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@learnify/design-system/components/ui/form';
import { Progress } from '@learnify/design-system/components/ui/progress';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { cn } from '@learnify/design-system/lib/utils';
import { ImageIcon, Loader2, RefreshCw, Upload, Video, X } from 'lucide-react';
import Image from 'next/image';
import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Control, UseFormSetValue } from 'react-hook-form';
import type { CourseFormValues, UploadProgress } from '../types';

interface MediaProps {
  control: Control<CourseFormValues>;
  setValue: UseFormSetValue<CourseFormValues>;
}

interface AssetPreviewProps {
  assetId: string | undefined;
  type: 'video' | 'image';
  onError?: () => void;
}

const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ACCEPTED_VIDEO_TYPES = ['video/mp4', 'video/webm'];
const MAX_FILE_SIZE = {
  video: 500 * 1024 * 1024, // 500MB
  image: 5 * 1024 * 1024, // 5MB
};

function AssetPreview({ assetId, type, onError }: AssetPreviewProps) {
  const [url, setUrl] = useState<string>();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function fetchUrl() {
      if (!assetId) return;

      try {
        setIsLoading(true);
        setError(false);
        const response = await getAssetUrl(assetId);

        if (!response.success || !response.data) {
          toast.error('Failed to fetch asset URL', {
            description:
              response.error?.errors?.[0].message ||
              response.error?.message ||
              'Something went wrong',
          });
          setError(true);
          onError?.();
          return;
        }

        setUrl(response.data.url);
      } catch (err) {
        console.error('Failed to fetch asset URL:', err);
        setError(true);
        onError?.();
      } finally {
        setIsLoading(false);
      }
    }

    fetchUrl();
  }, [assetId, onError]);

  if (!assetId || error) return null;

  return (
    <div className="relative mt-4 overflow-hidden rounded-lg border bg-muted/20">
      <AspectRatio ratio={16 / 9}>
        {isLoading && <Skeleton className="absolute inset-0 h-full w-full" />}
        {type === 'video' && url && (
          <MuxPlayer
            streamType="on-demand"
            playbackId={url}
            metadata={{
              video_title: 'Course Preview',
            }}
            thumbnailTime={0}
            className={cn(
              'h-full w-full object-cover transition-opacity duration-300',
              isLoading ? 'opacity-0' : 'opacity-100'
            )}
            onCanPlay={() => setIsLoading(false)}
            onError={() => {
              setError(true);
              onError?.();
            }}
          />
        )}
        {type === 'image' && url && (
          <Image
            src={url}
            alt="Course thumbnail"
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className={cn(
              'h-full w-full object-cover transition-opacity duration-300',
              isLoading ? 'opacity-0' : 'opacity-100'
            )}
            onLoad={() => setIsLoading(false)}
            onError={() => {
              setError(true);
              onError?.();
            }}
          />
        )}
      </AspectRatio>
    </div>
  );
}

export function Media({ control, setValue }: MediaProps) {
  const [thumbnailProgress, setThumbnailProgress] = useState<UploadProgress>({
    progress: 0,
    status: 'idle',
  });
  const [videoProgress, setVideoProgress] = useState<UploadProgress>({
    progress: 0,
    status: 'idle',
  });

  // Store the last selected files for retry
  const lastThumbnailFile = useRef<File | null>(null);
  const lastVideoFile = useRef<File | null>(null);

  // Add refs for file inputs
  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = useCallback(
    async (
      file: File,
      fileType: 'video' | 'image',
      setProgress: (progress: UploadProgress) => void,
      onComplete: (assetId: string | undefined) => void
    ) => {
      try {
        // Validate file type
        const acceptedTypes =
          fileType === 'video' ? ACCEPTED_VIDEO_TYPES : ACCEPTED_IMAGE_TYPES;
        if (!acceptedTypes.includes(file.type)) {
          toast.error('Invalid file type', {
            description: `Accepted types: ${acceptedTypes.join(', ')}`,
          });
          return;
        }

        // Validate file size
        if (file.size > MAX_FILE_SIZE[fileType]) {
          toast.error('File too large', {
            description: `Maximum size: ${MAX_FILE_SIZE[fileType] / (1024 * 1024)}MB`,
          });
          return;
        }

        setProgress({ progress: 0, status: 'uploading' });

        // Get upload URL
        const uploadUrlResponse = await getUploadUrl({
          filename: file.name,
          contentType: file.type,
          fileSize: file.size,
          type: fileType.toUpperCase() as 'VIDEO' | 'IMAGE',
          purpose: fileType === 'video' ? 'COURSE_PREVIEW' : 'COURSE_THUMBNAIL',
        });

        if (!uploadUrlResponse.success || !uploadUrlResponse.data) {
          toast.error('Upload failed', {
            description:
              uploadUrlResponse.error?.errors?.[0].message ||
              uploadUrlResponse.error?.message ||
              'Failed to get upload URL',
          });
          setProgress({
            progress: 0,
            status: 'error',
            error: 'Failed to get upload URL',
          });
          return;
        }
        // Upload file with progress tracking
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
            reject(new Error('Upload failed'))
          );
          xhr.open('PUT', url);
          xhr.setRequestHeader('Content-Type', file.type);
          xhr.send(file);
        });

        // Complete upload
        const completeResponse = await completeUpload(assetId);
        if (!completeResponse.success) {
          toast.error('Upload failed', {
            description:
              completeResponse.error?.errors?.[0].message ||
              completeResponse.error?.message ||
              'Failed to complete upload',
          });
          setProgress({
            progress: 0,
            status: 'error',
            error: 'Failed to complete upload',
          });
          return;
        }

        // Clear the stored file on successful upload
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
          error instanceof Error
            ? error.message
            : 'An unexpected error occurred';
        setProgress({
          progress: 0,
          status: 'error',
          error: message,
        });
        toast.error('Upload failed', {
          description: message,
        });
        onComplete(undefined);
      }
    },
    []
  );

  const handleThumbnailChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      lastThumbnailFile.current = file;
      await handleFileUpload(file, 'image', setThumbnailProgress, (assetId) => {
        if (assetId) {
          setValue('thumbnailId', assetId, { shouldValidate: true });
        }
      });
    },
    [setValue, handleFileUpload]
  );

  const handleVideoChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      lastVideoFile.current = file;
      await handleFileUpload(file, 'video', setVideoProgress, (assetId) => {
        if (assetId) {
          setValue('previewVideoId', assetId, { shouldValidate: true });
        }
      });
    },
    [setValue, handleFileUpload]
  );

  const handleRetry = useCallback(
    async (type: 'video' | 'image') => {
      const file =
        type === 'image' ? lastThumbnailFile.current : lastVideoFile.current;
      if (!file) return;

      if (type === 'image') {
        await handleFileUpload(
          file,
          'image',
          setThumbnailProgress,
          (assetId) => {
            if (assetId) {
              setValue('thumbnailId', assetId, { shouldValidate: true });
            }
          }
        );
      } else {
        await handleFileUpload(file, 'video', setVideoProgress, (assetId) => {
          if (assetId) {
            setValue('previewVideoId', assetId, { shouldValidate: true });
          }
        });
      }
    },
    [handleFileUpload, setValue]
  );

  const renderUploadProgress = (
    progress: UploadProgress,
    type: 'video' | 'image'
  ) => {
    if (progress.status === 'idle') return null;

    return (
      <div className="mt-2 space-y-2">
        <Progress value={progress.progress} className="h-2" />
        <div className="flex items-center gap-2">
          {progress.status === 'uploading' && (
            <Loader2 className="h-4 w-4 animate-spin" />
          )}
          <span className="text-muted-foreground text-sm">
            {progress.status === 'uploading'
              ? `Uploading... ${progress.progress}%`
              : progress.status === 'completed'
                ? 'Upload complete'
                : progress.error}
          </span>
          {progress.status === 'error' && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => handleRetry(type)}
              className="ml-2"
            >
              <RefreshCw className="mr-1 h-4 w-4" />
              Retry
            </Button>
          )}
        </div>
      </div>
    );
  };

  interface UploadButtonProps {
    type: 'video' | 'image';
    field: { value: string | undefined };
    isUploading: boolean;
    onClick: () => void;
    onClear: () => void;
  }

  const renderUploadButton = ({
    type,
    field,
    isUploading,
    onClick,
    onClear,
  }: UploadButtonProps) => (
    <div className="flex items-center gap-4">
      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={onClick}
        disabled={isUploading}
      >
        {type === 'image' ? (
          <ImageIcon className="mr-2 h-4 w-4" />
        ) : (
          <Video className="mr-2 h-4 w-4" />
        )}
        {!field.value && !isUploading && <Upload className="mr-2 h-4 w-4" />}
        {field.value
          ? `Change ${type === 'video' ? 'Video' : 'Thumbnail'}`
          : `Upload ${type === 'video' ? 'Video' : 'Thumbnail'}`}
      </Button>
      {field.value && (
        <Button type="button" variant="ghost" size="icon" onClick={onClear}>
          <X className="h-4 w-4" />
        </Button>
      )}
    </div>
  );

  return (
    <div className="space-y-8">
      <FormField
        control={control}
        name="thumbnailId"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Course Thumbnail</FormLabel>
            <FormControl>
              <div className="space-y-4">
                {renderUploadButton({
                  type: 'image',
                  field,
                  isUploading: thumbnailProgress.status === 'uploading',
                  onClick: () => thumbnailInputRef.current?.click(),
                  onClear: () => {
                    field.onChange('');
                    setThumbnailProgress({ progress: 0, status: 'idle' });
                    lastThumbnailFile.current = null;
                    if (thumbnailInputRef.current) {
                      thumbnailInputRef.current.value = '';
                    }
                  },
                })}
                <input
                  ref={thumbnailInputRef}
                  type="file"
                  accept={ACCEPTED_IMAGE_TYPES.join(',')}
                  className="hidden"
                  onChange={handleThumbnailChange}
                />
                {renderUploadProgress(thumbnailProgress, 'image')}
                <AssetPreview
                  assetId={field.value}
                  type="image"
                  onError={() => {
                    field.onChange('');
                    setThumbnailProgress({ progress: 0, status: 'idle' });
                    lastThumbnailFile.current = null;
                    if (thumbnailInputRef.current) {
                      thumbnailInputRef.current.value = '';
                    }
                  }}
                />
              </div>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="previewVideoId"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Preview Video</FormLabel>
            <FormControl>
              <div className="space-y-4">
                {renderUploadButton({
                  type: 'video',
                  field,
                  isUploading: videoProgress.status === 'uploading',
                  onClick: () => videoInputRef.current?.click(),
                  onClear: () => {
                    field.onChange('');
                    setVideoProgress({ progress: 0, status: 'idle' });
                    lastVideoFile.current = null;
                    if (videoInputRef.current) {
                      videoInputRef.current.value = '';
                    }
                  },
                })}
                <input
                  ref={videoInputRef}
                  type="file"
                  accept={ACCEPTED_VIDEO_TYPES.join(',')}
                  className="hidden"
                  onChange={handleVideoChange}
                />
                {renderUploadProgress(videoProgress, 'video')}
                <AssetPreview
                  assetId={field.value}
                  type="video"
                  onError={() => {
                    field.onChange('');
                    setVideoProgress({ progress: 0, status: 'idle' });
                    lastVideoFile.current = null;
                    if (videoInputRef.current) {
                      videoInputRef.current.value = '';
                    }
                  }}
                />
              </div>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}
