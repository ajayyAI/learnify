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
import { toast } from '@learnify/design-system/components/ui/sonner';
import { cn } from '@learnify/design-system/lib/utils';
import { ImageIcon, Loader2, RefreshCw, Upload, Video, X } from 'lucide-react';
import Image from 'next/image';
import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Control, UseFormSetValue } from 'react-hook-form';
import type {
  CourseFormValues,
  UploadProgress as ProgressType,
} from '../types';

interface MediaProps {
  control: Control<CourseFormValues>;
  setValue: UseFormSetValue<CourseFormValues>;
}

interface AssetPreviewProps {
  assetId: string | undefined;
  type: 'video' | 'image';
  onError?: () => void;
  className?: string;
}

interface AssetCache {
  [key: string]: {
    url: string;
    timestamp: number;
  };
}

// Cache URLs for 5 minutes
const CACHE_DURATION = 5 * 60 * 1000;
const assetUrlCache: AssetCache = {};

function useAssetUrl(assetId: string | undefined) {
  const [state, setState] = useState<{
    url?: string;
    isLoading: boolean;
    error: boolean;
  }>({
    url: undefined,
    isLoading: true,
    error: false,
  });

  useEffect(() => {
    let isMounted = true;

    async function fetchUrl() {
      if (!assetId) {
        setState((prev) => ({ ...prev, isLoading: false }));
        return;
      }

      try {
        setState((prev) => ({ ...prev, isLoading: true, error: false }));

        // Check cache first
        const cached = assetUrlCache[assetId];
        if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
          setState((prev) => ({
            ...prev,
            url: cached.url,
            isLoading: false,
          }));
          return;
        }

        const response = await getAssetUrl(assetId);

        if (!isMounted) return;

        if (!response.success || !response.data) {
          toast.error('Failed to fetch asset URL', {
            description:
              response.error?.errors?.[0].message ||
              response.error?.message ||
              'Something went wrong',
          });
          setState((prev) => ({ ...prev, error: true }));
          return;
        }

        // Cache the URL
        assetUrlCache[assetId] = {
          url: response.data.url,
          timestamp: Date.now(),
        };

        setState((prev) => ({
          ...prev,
          url: response?.data?.url,
          isLoading: false,
        }));
      } catch (err) {
        if (!isMounted) return;
        console.error('Failed to fetch asset URL:', err);
        setState((prev) => ({ ...prev, error: true }));
      } finally {
        if (isMounted) {
          setState((prev) => ({ ...prev, isLoading: false }));
        }
      }
    }

    fetchUrl();
    return () => {
      isMounted = false;
    };
  }, [assetId]);

  const setError = useCallback(() => {
    setState((prev) => ({ ...prev, error: true }));
  }, []);

  const setIsLoading = useCallback((loading: boolean) => {
    setState((prev) => ({ ...prev, isLoading: loading }));
  }, []);

  return { ...state, setError, setIsLoading };
}

const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ACCEPTED_VIDEO_TYPES = ['video/mp4', 'video/webm'];
const MAX_FILE_SIZE = {
  video: 500 * 1024 * 1024, // 500MB
  image: 5 * 1024 * 1024, // 5MB
};

const UPLOAD_MESSAGES = {
  UPLOADING: 'Uploading your file...',
  PROCESSING: 'Processing your file...',
  COMPLETE: 'Upload complete!',
  ERROR: 'Upload failed',
  SIZE_ERROR: (type: 'video' | 'image') =>
    `File too large. Maximum size: ${MAX_FILE_SIZE[type] / (1024 * 1024)}MB`,
  TYPE_ERROR: (types: string[]) =>
    `Invalid file type. Accepted types: ${types.join(', ')}`,
};

type FileType = 'video' | 'image';

interface FileValidation {
  type: FileType;
  maxSize: number;
  acceptedTypes: string[];
}

const FILE_VALIDATIONS: Record<FileType, FileValidation> = {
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

function validateFile(file: File, validation: FileValidation): string | null {
  if (!validation.acceptedTypes.includes(file.type)) {
    return UPLOAD_MESSAGES.TYPE_ERROR(validation.acceptedTypes);
  }
  if (file.size > validation.maxSize) {
    return UPLOAD_MESSAGES.SIZE_ERROR(validation.type);
  }
  return null;
}

interface DropZoneProps {
  type: FileType;
  onFileDrop: (file: File) => void;
  disabled?: boolean;
  children: React.ReactNode;
}

function DropZone({ type, onFileDrop, disabled, children }: DropZoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDrag = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (disabled) return;

      if (e.type === 'dragenter' || e.type === 'dragover') {
        setIsDragging(true);
      } else if (e.type === 'dragleave') {
        setIsDragging(false);
      }
    },
    [disabled]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (disabled) return;

      setIsDragging(false);

      const file = e.dataTransfer.files?.[0];
      if (!file) return;

      const validation = FILE_VALIDATIONS[type];
      const error = validateFile(file, validation);

      if (error) {
        toast.error('Invalid file', { description: error });
        return;
      }

      onFileDrop(file);
    },
    [type, onFileDrop, disabled]
  );

  return (
    // biome-ignore lint/nursery/noStaticElementInteractions: <explanation>
    <div
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      className={cn(
        'relative rounded-lg border-2 border-dashed transition-colors duration-200',
        isDragging
          ? 'border-primary bg-muted/50'
          : 'border-muted-foreground/25',
        disabled && 'cursor-not-allowed opacity-60'
      )}
    >
      {isDragging && (
        <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-primary/10 backdrop-blur-sm">
          <p className="font-medium text-sm">Drop your file here</p>
        </div>
      )}
      {children}
    </div>
  );
}

function AssetPreview({
  assetId,
  type,
  onError,
  className,
}: AssetPreviewProps) {
  const { url, isLoading, error, setError, setIsLoading } =
    useAssetUrl(assetId);

  useEffect(() => {
    if (error) {
      onError?.();
    }
  }, [error, onError]);

  if (!assetId || error) return null;

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-lg border bg-muted/20',
        !url && 'min-h-[200px]',
        className
      )}
    >
      <AspectRatio ratio={16 / 9}>
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-muted/20">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        )}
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
              setError();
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
              setError();
              onError?.();
            }}
          />
        )}
      </AspectRatio>
    </div>
  );
}

interface UploadButtonProps {
  type: FileType;
  field: { value: string | undefined };
  isUploading: boolean;
  onClick: () => void;
  onClear: () => void;
  disabled?: boolean;
}

function UploadButton({
  type,
  field,
  isUploading,
  onClick,
  onClear,
  disabled,
}: UploadButtonProps) {
  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant={field.value ? 'secondary' : 'outline'}
        className={cn(
          'flex-1 transition-all duration-200',
          isUploading && 'opacity-50'
        )}
        onClick={onClick}
        disabled={disabled || isUploading}
      >
        <div className="flex w-full items-center justify-center">
          {type === 'image' ? (
            <ImageIcon className="mr-2 h-4 w-4" />
          ) : (
            <Video className="mr-2 h-4 w-4" />
          )}
          {!field.value && !isUploading && <Upload className="mr-2 h-4 w-4" />}
          {isUploading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : null}
          <span>
            {field.value
              ? `Change ${type === 'video' ? 'Video' : 'Thumbnail'}`
              : `Upload ${type === 'video' ? 'Video' : 'Thumbnail'}`}
          </span>
        </div>
      </Button>
      {field.value && (
        <Button
          type="button"
          variant="destructive"
          size="icon"
          onClick={onClear}
          disabled={disabled}
          className="transition-all duration-200 hover:bg-destructive/90"
        >
          <X className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}

interface UploadProgressProps {
  progress: ProgressType;
  type: FileType;
  onRetry: () => void;
}

function UploadProgress({ progress, onRetry }: UploadProgressProps) {
  if (progress.status === 'idle') return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">
          {progress.status === 'uploading'
            ? UPLOAD_MESSAGES.UPLOADING
            : progress.status === 'completed'
              ? UPLOAD_MESSAGES.COMPLETE
              : progress.error}
        </span>
        {progress.status === 'uploading' && (
          <span className="font-medium">{progress.progress}%</span>
        )}
      </div>
      <Progress
        value={progress.progress}
        className={cn(
          'h-1.5 transition-colors duration-200',
          progress.status === 'completed' && 'bg-green-500'
        )}
      />
      {progress.status === 'error' && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onRetry}
          className="mt-2"
        >
          <RefreshCw className="mr-2 h-4 w-4" />
          Try Again
        </Button>
      )}
    </div>
  );
}

export function Media({ control, setValue }: MediaProps) {
  const [thumbnailProgress, setThumbnailProgress] = useState<ProgressType>({
    progress: 0,
    status: 'idle',
  });
  const [videoProgress, setVideoProgress] = useState<ProgressType>({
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
      fileType: FileType,
      setProgress: (progress: ProgressType) => void,
      onComplete: (assetId: string | undefined) => void
    ) => {
      try {
        const validation = FILE_VALIDATIONS[fileType];
        const error = validateFile(file, validation);

        if (error) {
          toast.error('Invalid file', { description: error });
          setProgress({
            progress: 0,
            status: 'error',
            error,
          });
          return;
        }

        setProgress({ progress: 0, status: 'uploading' });

        const uploadUrlResponse = await getUploadUrl({
          filename: file.name,
          contentType: file.type,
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
          error instanceof Error
            ? error.message
            : 'An unexpected error occurred';
        setProgress({
          progress: 0,
          status: 'error',
          error: message,
        });
        toast.error('Upload failed', { description: message });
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
                    field={field}
                    isUploading={thumbnailProgress.status === 'uploading'}
                    onClick={() => thumbnailInputRef.current?.click()}
                    onClear={() => {
                      field.onChange('');
                      setThumbnailProgress({ progress: 0, status: 'idle' });
                      lastThumbnailFile.current = null;
                      if (thumbnailInputRef.current) {
                        thumbnailInputRef.current.value = '';
                      }
                    }}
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
                    type="image"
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
                    field={field}
                    isUploading={videoProgress.status === 'uploading'}
                    onClick={() => videoInputRef.current?.click()}
                    onClear={() => {
                      field.onChange('');
                      setVideoProgress({ progress: 0, status: 'idle' });
                      lastVideoFile.current = null;
                      if (videoInputRef.current) {
                        videoInputRef.current.value = '';
                      }
                    }}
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
                    type="video"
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
              </DropZone>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}
