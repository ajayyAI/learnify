'use client';

import {
  completeUpload,
  getUploadUrl,
} from '@/app/actions/course/upload-media';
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
import { Image, Loader2, Video, X } from 'lucide-react';
import type React from 'react';
import { useCallback, useState } from 'react';
import type { Control, UseFormSetValue } from 'react-hook-form';
import type { CourseFormValues, UploadProgress } from '../types';

interface MediaProps {
  control: Control<CourseFormValues>;
  setValue: UseFormSetValue<CourseFormValues>;
}

const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ACCEPTED_VIDEO_TYPES = ['video/mp4', 'video/webm'];
const MAX_FILE_SIZE = {
  video: 500 * 1024 * 1024, // 500MB
  image: 5 * 1024 * 1024, // 5MB
};

export function Media({ control, setValue }: MediaProps) {
  const [thumbnailProgress, setThumbnailProgress] = useState<UploadProgress>({
    progress: 0,
    status: 'idle',
  });
  const [videoProgress, setVideoProgress] = useState<UploadProgress>({
    progress: 0,
    status: 'idle',
  });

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
              uploadUrlResponse.error?.message || 'Failed to get upload URL',
          });
          setProgress({
            progress: 0,
            status: 'error',
            error: 'Failed to get upload URL',
          });
          return;
        }

        // Upload file
        const { url, assetId } = uploadUrlResponse.data;
        const response = await fetch(url, {
          method: 'PUT',
          body: file,
          headers: {
            'Content-Type': file.type,
          },
        });

        if (!response.ok) {
          toast.error('Upload failed', {
            description: 'Failed to upload file to storage',
          });
          setProgress({
            progress: 0,
            status: 'error',
            error: 'Failed to upload file',
          });
          return;
        }

        // Complete upload
        const completeResponse = await completeUpload(assetId);
        if (!completeResponse.success) {
          toast.error('Upload failed', {
            description:
              completeResponse.error?.message || 'Failed to complete upload',
          });
          setProgress({
            progress: 0,
            status: 'error',
            error: 'Failed to complete upload',
          });
          return;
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

      await handleFileUpload(file, 'video', setVideoProgress, (assetId) => {
        if (assetId) {
          setValue('previewVideoId', assetId, { shouldValidate: true });
        }
      });
    },
    [setValue, handleFileUpload]
  );

  const renderUploadProgress = (progress: UploadProgress) => {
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
              ? 'Uploading...'
              : progress.status === 'completed'
                ? 'Upload complete'
                : progress.error}
          </span>
        </div>
      </div>
    );
  };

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
                <div className="flex items-center gap-4">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() =>
                      document.getElementById('thumbnail')?.click()
                    }
                    disabled={thumbnailProgress.status === 'uploading'}
                  >
                    <Image className="mr-2 h-4 w-4" />
                    {field.value ? 'Change Thumbnail' : 'Upload Thumbnail'}
                  </Button>
                  {field.value && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        field.onChange('');
                        setThumbnailProgress({ progress: 0, status: 'idle' });
                      }}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                <input
                  id="thumbnail"
                  type="file"
                  accept={ACCEPTED_IMAGE_TYPES.join(',')}
                  className="hidden"
                  onChange={handleThumbnailChange}
                />
                {renderUploadProgress(thumbnailProgress)}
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
                <div className="flex items-center gap-4">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => document.getElementById('video')?.click()}
                    disabled={videoProgress.status === 'uploading'}
                  >
                    <Video className="mr-2 h-4 w-4" />
                    {field.value ? 'Change Video' : 'Upload Video'}
                  </Button>
                  {field.value && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        field.onChange('');
                        setVideoProgress({ progress: 0, status: 'idle' });
                      }}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                <input
                  id="video"
                  type="file"
                  accept={ACCEPTED_VIDEO_TYPES.join(',')}
                  className="hidden"
                  onChange={handleVideoChange}
                />
                {renderUploadProgress(videoProgress)}
              </div>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}
