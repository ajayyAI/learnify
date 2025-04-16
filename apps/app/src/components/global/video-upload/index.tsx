'use client';

import { useVideoUploadProcess } from '@/hooks/video-upload';
import type { VideoUploadRequest, VideoUploadResponse } from '@/services';
import { Play } from 'lucide-react';
import { useCallback, useState } from 'react';
import type { ReactNode } from 'react';
import { FileUpload, type FileValidationOptions } from '../file-upload';

export interface VideoUploadProps {
  /**
   * ID of the lesson to upload video for
   */
  lessonId: string;
  /**
   * Title of the lesson (used for alt text)
   */
  lessonTitle?: string;
  /**
   * Called when video upload is successful and confirmed
   */
  onComplete?: (data: { assetId: string; durationSeconds?: number }) => void;
  /**
   * Called when upload is canceled
   */
  onCancel?: () => void;
  /**
   * Whether to show the video preview after upload
   */
  showPreview?: boolean;
  /**
   * CSS class for the container
   */
  className?: string;
  /**
   * Whether to disable the upload
   */
  disabled?: boolean;
  /**
   * Whether to auto-upload on file select
   */
  autoUpload?: boolean;
  /**
   * Custom validation options
   */
  validationOptions?: FileValidationOptions;
  /**
   * Whether to show existing video data if available
   */
  showExistingVideo?: boolean;
  /**
   * Custom component to render existing video
   */
  existingVideoRenderer?: ReactNode;
  /**
   * Whether to allow replacing existing video
   */
  allowReplace?: boolean;

  /**
   * Whether to confirm upload after completion
   */
  confirmAfterUpload?: boolean;
}

/**
 * Video upload component specialized for course lesson videos
 * Uses the reusable FileUpload component with video-specific configuration
 */
export function VideoUpload({
  lessonId,
  lessonTitle = '',
  onComplete,
  onCancel,
  showPreview = true,
  className = '',
  disabled = false,
  autoUpload = false,
  validationOptions,
  confirmAfterUpload = false,
  existingVideoRenderer: _existingVideoRenderer,
}: VideoUploadProps) {
  const [, setUploadData] = useState<{ assetId: string } | null>(null);

  // Initialize the video upload process hooks
  const { uploadVideo, confirmUpload } = useVideoUploadProcess({
    onConfirmSuccess: (data) => {
      if (onComplete) {
        onComplete(data);
      }
    },
  });

  // Default validation options for video files
  const defaultValidationOptions: FileValidationOptions = {
    maxSizeBytes: 3 * 1024 * 1024 * 1024, // 3GB
    allowedTypes: ['video/mp4', 'video/webm', 'video/quicktime', 'video/avi'],
    ...validationOptions,
  };

  // Function to get upload URL and metadata
  const getUploadDetails = useCallback(
    async (file: File) => {
      // Request upload URL using our hook
      const uploadResult = await uploadVideo({
        lessonId,
        fileName: file.name,
        mimeType: file.type,
        fileSizeBytes: file.size,
        altText: `Video for ${lessonTitle || 'lesson'}`,
      } as VideoUploadRequest);

      // Add index signature to make TypeScript happy
      const result = {
        ...uploadResult,
        [Symbol.iterator]: undefined, // This will be removed by the spread operator
      } as VideoUploadResponse & { [key: string]: unknown };

      setUploadData(result);
      return result;
    },
    [lessonId, lessonTitle, uploadVideo]
  );

  // Function to confirm upload completion
  const handleConfirmUpload = useCallback(
    async (assetId: string) => {
      return await confirmUpload(assetId);
    },
    [confirmUpload]
  );

  return (
    <div className={className}>
      <FileUpload
        id={`video-upload-${lessonId}`}
        label="Upload a video file"
        description="MP4, WebM, QuickTime, AVI up to 3GB"
        validationOptions={defaultValidationOptions}
        getUploadDetails={getUploadDetails}
        confirmUpload={confirmAfterUpload ? handleConfirmUpload : undefined}
        onCancel={onCancel}
        showPreview={showPreview}
        autoUpload={autoUpload}
        disabled={disabled}
        icon={<Play className="h-6 w-6 text-muted-foreground" />}
        accept="video/mp4,video/webm,video/quicktime,video/avi"
      />
    </div>
  );
}

/**
 * Component to display existing video data with playback controls
 */
export function ExistingVideoPreview({
  videoData,
  onReplace,
  allowReplace = true,
}: {
  videoData: {
    streamingUrl: string;
    thumbnailUrl?: string;
    playbackId?: string;
    durationSeconds?: number;
  };
  onReplace?: () => void;
  allowReplace?: boolean;
}) {
  if (!videoData) return null;

  const formatDuration = (seconds?: number): string => {
    if (!seconds) return '0:00';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="rounded-md border p-4">
      <div className="mb-4 flex items-center">
        <div className="mr-2 flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
          <Play className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h4 className="font-medium text-sm">Video Content</h4>
          {videoData.durationSeconds && (
            <p className="text-muted-foreground text-xs">
              {formatDuration(videoData.durationSeconds)} minutes
            </p>
          )}
        </div>
      </div>

      {videoData.thumbnailUrl && (
        <div className="mb-4 aspect-video overflow-hidden rounded-md bg-muted">
          <div
            className="h-full w-full bg-center bg-cover"
            style={{ backgroundImage: `url(${videoData.thumbnailUrl})` }}
            role="img"
            aria-label="Video thumbnail"
          />
        </div>
      )}

      <div className="flex justify-end">
        {allowReplace && onReplace && (
          <button
            type="button"
            className="text-primary text-sm hover:underline"
            onClick={onReplace}
          >
            Replace Video
          </button>
        )}
      </div>
    </div>
  );
}
