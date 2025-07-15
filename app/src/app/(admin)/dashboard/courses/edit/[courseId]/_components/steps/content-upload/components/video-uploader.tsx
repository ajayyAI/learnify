'use client';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  FileUpload,
  FileUploadDropzone,
  FileUploadTrigger,
} from '@/components/ui/file-upload';
import { toast } from '@/components/ui/sonner';
import { useDeleteAsset } from '@/hooks/assets';
import type { Lesson } from '@/hooks/course-form/schema';
import { Trash2, Upload } from 'lucide-react';
import type React from 'react';
import { useCallback } from 'react';
import { useLessonStatus } from '../hooks/use-lesson-status';
import type { VideoUploadState } from '../hooks/use-video-upload-service';
import { VideoStatusCard } from './video-status-card';

interface VideoUploaderProps {
  lesson: Lesson;
  uploadState: VideoUploadState;
  onUpload: (file: File) => Promise<void>;
  onCancel: () => void;
  onRetry: () => void;
  onContentUpdate: (content: Lesson['content']) => void;
}

export const VideoUploader: React.FC<VideoUploaderProps> = ({
  lesson,
  uploadState,
  onUpload,
  onCancel,
  onRetry,
  onContentUpdate,
}) => {
  const { getLessonStatus } = useLessonStatus();
  const deleteAssetMutation = useDeleteAsset();

  const statusInfo = getLessonStatus(lesson, uploadState);
  const videoContent =
    lesson.content?.contentType === 'VIDEO' ? lesson.content : null;

  const handleFileSelect = useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file) return;

      try {
        await onUpload(file);
      } catch (error) {
        // Error handling is done in the upload service
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.error('Upload failed:', error);
      }
    },
    [onUpload]
  );

  const handleRemoveVideo = useCallback(async () => {
    if (!videoContent?.mediaAssetId) return;

    try {
      await deleteAssetMutation.mutateAsync(videoContent.mediaAssetId);
      onContentUpdate(undefined);
      toast.success('Video removed');
    } catch (_error) {
      toast.error('Failed to remove video');
    }
  }, [videoContent?.mediaAssetId, deleteAssetMutation, onContentUpdate]);

  const handleRetryUpload = useCallback(() => {
    // Create file input for retry
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'video/*';
    input.onchange = (event) => {
      const files = (event.target as HTMLInputElement).files;
      if (files && files.length > 0) {
        handleFileSelect(Array.from(files));
      }
    };
    input.click();
    onRetry();
  }, [handleFileSelect, onRetry]);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">Video Content</CardTitle>
            <CardDescription>
              Upload your lesson video (MP4, MOV, AVI • Max 5GB)
            </CardDescription>
          </div>
          {statusInfo.status === 'ready' && (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleRemoveVideo}
              disabled={deleteAssetMutation.isPending}
            >
              <Trash2 size={16} className="mr-2" />
              Remove Video
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Upload Interface - only show when can upload */}
        {statusInfo.canUpload && statusInfo.status === 'empty' && (
          <FileUpload
            value={[]}
            onValueChange={handleFileSelect}
            accept="video/*"
            maxFiles={1}
            maxSize={5 * 1024 * 1024 * 1024} // 5GB
          >
            <FileUploadDropzone className="border-2 border-muted-foreground/25 border-dashed p-8 transition-colors hover:border-primary/50 hover:bg-muted/25">
              <div className="flex flex-col items-center justify-center space-y-4 text-center">
                <div className="rounded-full bg-muted p-4">
                  <Upload size={32} className="text-muted-foreground" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg">Upload Video</h3>
                  <p className="text-muted-foreground text-sm">
                    Drop your video file here or click to browse
                  </p>
                  <p className="mt-1 text-muted-foreground text-xs">
                    Supports MP4, MOV, AVI • Max 5GB
                  </p>
                </div>
                <FileUploadTrigger asChild>
                  <Button type="button" variant="secondary">
                    Select Video
                  </Button>
                </FileUploadTrigger>
              </div>
            </FileUploadDropzone>
          </FileUpload>
        )}

        {/* Status Card - show for all non-empty states */}
        {statusInfo.status !== 'empty' && (
          <VideoStatusCard
            status={statusInfo.status}
            lessonTitle={lesson.title}
            progress={statusInfo.progress}
            error={statusInfo.error}
            playbackId={videoContent?.videoPlaybackData?.playbackId}
            playbackToken={
              videoContent?.videoPlaybackData?.tokens?.playback?.token
            }
            thumbnailToken={
              videoContent?.videoPlaybackData?.tokens?.thumbnail?.token
            }
            onCancel={
              statusInfo.status === 'uploading' ||
              statusInfo.status === 'preparing'
                ? onCancel
                : undefined
            }
            onRetry={statusInfo.canRetry ? handleRetryUpload : undefined}
          />
        )}
      </CardContent>
    </Card>
  );
};
