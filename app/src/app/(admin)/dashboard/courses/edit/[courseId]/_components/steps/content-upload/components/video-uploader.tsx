'use client';

import { VideoPlayer } from '@/components/global/video-player';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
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
import { Progress } from '@/components/ui/progress';
import { toast } from '@/components/ui/sonner';
import { useDeleteAsset } from '@/hooks/assets';
import type { Lesson } from '@/hooks/course-form/schema';
import { cn } from '@/lib/utils';
import { useCourseUploadContext } from '@/providers/course-upload-provider';
import { Check, Clock, Loader2, Trash2, Upload, Video, X } from 'lucide-react';
import { useCallback, useState } from 'react';
import { StatusBadge, type StatusType } from './status-badge';

interface UploadStatus {
  type: string;
  progress: number;
  error?: string;
  canDelete: boolean;
  canCancel: boolean;
}

interface VideoContent {
  contentType: 'VIDEO';
  processingStatus?: 'READY' | 'PROCESSING' | 'FAILED' | 'PENDING';
  mediaAssetId?: string; // Only present when actual video file exists
  videoPlaybackData?: {
    playbackId: string;
  };
}

interface VideoUploaderProps {
  lesson: Lesson;
  onContentUpdate: (content: Lesson['content']) => void;
}

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
export function VideoUploader({ lesson, onContentUpdate }: VideoUploaderProps) {
  const { queueVideoUpload, getLessonUploads } = useCourseUploadContext();
  const deleteAssetMutation = useDeleteAsset();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  // Get current uploads for this lesson - use direct call to get fresh data
  const lessonUploads = getLessonUploads(lesson.id || '');
  const currentUpload = lessonUploads.find(
    (upload) =>
      upload.type === 'video' &&
      !['completed', 'failed'].includes(upload.status)
  );

  const videoContent =
    lesson.content?.contentType === 'VIDEO' ? lesson.content : null;

  // Handle file selection
  const handleFileSelect = useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file || !lesson.id) return;

      // Check if lesson has a temporary ID (shouldn't happen with the fix, but good safety check)
      if (lesson.id.startsWith('lesson-')) {
        toast.error(
          'Please save the curriculum first before uploading content'
        );
        return;
      }

      // Check if there's already an upload in progress
      if (currentUpload) {
        toast.error('An upload is already in progress for this lesson');
        return;
      }

      try {
        queueVideoUpload(lesson.id, lesson.title, file, (completedUpload) => {
          // Handle upload completion
          if (completedUpload.type === 'video' && completedUpload.assetId) {
            onContentUpdate({
              contentType: 'VIDEO',
              mediaAssetId: completedUpload.assetId,
              processingStatus: 'PROCESSING',
            });
          }
        });
        toast.success('Video upload queued');
      } catch (error) {
        // biome-ignore lint/suspicious/noConsole: Error logging for debugging
        console.error('Upload queue error:', error);
      }
    },
    [lesson.id, lesson.title, queueVideoUpload, currentUpload, onContentUpdate]
  );

  // Handle video removal
  const handleRemoveVideo = useCallback(async () => {
    if (!videoContent?.mediaAssetId) return;

    try {
      await deleteAssetMutation.mutateAsync(videoContent.mediaAssetId);
      onContentUpdate(undefined);
      toast.success('Video removed successfully');
      setShowDeleteDialog(false);
    } catch (_error) {
      toast.error('Failed to remove video');
    }
  }, [videoContent?.mediaAssetId, deleteAssetMutation, onContentUpdate]);

  // Determine current status
  const getStatus = () => {
    // Priority 1: Active upload
    if (currentUpload) {
      return getUploadStatus(currentUpload);
    }

    // Priority 2: Server content - but only if we have actual content
    if (videoContent) {
      const serverStatus = getServerContentStatus(videoContent);
      // If server status is empty, fall through to empty state
      if (serverStatus.type !== 'empty') {
        return serverStatus;
      }
    }

    // Priority 3: Empty state (no content or content without actual media)
    return getEmptyStatus();
  };

  // biome-ignore lint/suspicious/noExplicitAny: Upload status is not typed
  const getUploadStatus = (upload: any): UploadStatus => ({
    type: upload.status,
    progress: upload.progress,
    error: upload.error,
    canDelete: upload.status === 'failed',
    canCancel: ['queued', 'preparing', 'uploading'].includes(upload.status),
  });

  const getServerContentStatus = (content: VideoContent): UploadStatus => {
    // Priority 1: If we have video playback data, it's ready
    if (content.videoPlaybackData?.playbackId) {
      return {
        type: 'ready',
        progress: 100,
        error: undefined,
        canDelete: true,
        canCancel: false,
      };
    }

    // Priority 2: Check if we actually have a media asset ID
    // If no mediaAssetId, treat as empty even if status is PROCESSING
    // This handles the case where a lesson is created but no video is uploaded yet
    if (!content.mediaAssetId) {
      return {
        type: 'empty',
        progress: 0,
        error: undefined,
        canDelete: false,
        canCancel: false,
      };
    }

    // Priority 3: Check processing status for actual media assets
    const processingStatus = content.processingStatus;
    if (processingStatus === 'READY') {
      return {
        type: 'ready',
        progress: 100,
        error: undefined,
        canDelete: true,
        canCancel: false,
      };
    }
    if (processingStatus === 'FAILED') {
      return {
        type: 'failed',
        progress: 0,
        error: 'Video processing failed',
        canDelete: true,
        canCancel: false,
      };
    }

    // Default to processing for any other status with actual media asset
    return {
      type: 'processing',
      progress: processingStatus === 'PROCESSING' ? 75 : 25,
      error: undefined,
      canDelete: true,
      canCancel: false,
    };
  };

  const getEmptyStatus = (): UploadStatus => ({
    type: 'empty',
    progress: 0,
    error: undefined,
    canDelete: false,
    canCancel: false,
  });

  const status = getStatus();

  // Render upload interface for empty state
  if (status.type === 'empty') {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Video Content</CardTitle>
          <CardDescription>
            Upload your lesson video (MP4, MOV, AVI • Max 3GB)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FileUpload
            onAccept={handleFileSelect}
            accept="video/*"
            maxFiles={1}
            maxSize={3 * 1024 * 1024 * 1024} // 3GB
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
                    Supports MP4, MOV, AVI • Max 3GB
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
        </CardContent>
      </Card>
    );
  }

  // Render status card for all other states
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">Video Content</CardTitle>
            <CardDescription>
              {status.type === 'ready' && 'Video ready for students'}
              {status.type === 'processing' && 'Video is being processed'}
              {status.type === 'queued' && 'Upload queued...'}
              {status.type === 'preparing' && 'Preparing upload...'}
              {status.type === 'uploading' && 'Uploading video...'}
              {status.type === 'failed' && 'Upload failed'}
            </CardDescription>
          </div>

          <div className="flex items-center gap-2">
            {/* Status Badge */}
            <StatusBadge
              status={status.type as StatusType}
              progress={status.progress}
            />

            {/* Action Buttons */}
            {status.canDelete && (
              <AlertDialog
                open={showDeleteDialog}
                onOpenChange={setShowDeleteDialog}
              >
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                  >
                    <Trash2 size={16} />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Remove Video</AlertDialogTitle>
                    <AlertDialogDescription>
                      Are you sure you want to remove this video? This action
                      cannot be undone and the video will be permanently
                      deleted.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleRemoveVideo}
                      disabled={deleteAssetMutation.isPending}
                      className="bg-destructive hover:bg-destructive/90"
                    >
                      {deleteAssetMutation.isPending ? (
                        <>
                          <Loader2 size={16} className="mr-2 animate-spin" />
                          Removing...
                        </>
                      ) : (
                        'Remove Video'
                      )}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Progress Bar */}
        {status.type === 'uploading' && (
          <Progress value={status.progress} className="h-2" />
        )}

        {/* Queue indicator */}
        {status.type === 'queued' && (
          <div className="rounded-md border border-muted bg-muted/50 p-3">
            <p className="text-muted-foreground text-sm">
              Upload queued - will start automatically
            </p>
          </div>
        )}

        {/* Error Message */}
        {status.error && (
          <div className="rounded-md border border-destructive/20 bg-destructive/5 p-3">
            <p className="text-destructive text-sm">{status.error}</p>
          </div>
        )}

        {/* Video Preview */}
        {status.type === 'ready' && videoContent?.videoPlaybackData && (
          <div className="aspect-video w-full overflow-hidden rounded-lg border bg-muted">
            <VideoPlayer
              playbackId={videoContent.videoPlaybackData.playbackId}
              title={lesson.title}
              playbackToken={
                videoContent.videoPlaybackData.tokens?.playback?.token
              }
              thumbnailToken={
                videoContent.videoPlaybackData.tokens?.thumbnail?.token
              }
              autoPlay={false}
              onError={(error: Error) => {
                // biome-ignore lint/suspicious/noConsole: Error logging for debugging
                console.error('Video preview error:', error);
              }}
              style={{ width: '100%', height: '100%' }}
            />
          </div>
        )}

        {/* Status Icon and Message */}
        <div className="flex items-start space-x-3">
          <div
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-full',
              status.type === 'ready'
                ? 'bg-green-100'
                : status.type === 'failed'
                  ? 'bg-destructive/10'
                  : 'bg-muted'
            )}
          >
            {status.type === 'ready' && (
              <Check size={20} className="text-green-600" />
            )}
            {status.type === 'failed' && (
              <X size={20} className="text-destructive" />
            )}
            {status.type === 'queued' && (
              <Clock size={20} className="text-muted-foreground" />
            )}
            {status.type === 'preparing' && (
              <Upload size={20} className="text-muted-foreground" />
            )}
            {status.type === 'uploading' && (
              <Upload size={20} className="text-blue-600" />
            )}
            {status.type === 'processing' && (
              <Video size={20} className="text-orange-600" />
            )}
          </div>

          <div className="flex-1 space-y-1">
            <p className="font-medium text-sm">
              {status.type === 'ready' && 'Video processed successfully'}
              {status.type === 'failed' && 'Upload failed'}
              {status.type === 'queued' && 'Upload queued'}
              {status.type === 'preparing' && 'Getting ready to upload'}
              {status.type === 'uploading' && 'Uploading to cloud storage'}
              {status.type === 'processing' && 'Video is being processed'}
            </p>

            <p className="text-muted-foreground text-xs">
              {status.type === 'ready' &&
                'Your video is ready and available to students'}
              {status.type === 'failed' &&
                'Please try uploading again or contact support'}
              {status.type === 'queued' &&
                'Upload will start automatically when a slot becomes available'}
              {status.type === 'preparing' &&
                'Setting up secure upload connection'}
              {status.type === 'uploading' &&
                `${status.progress}% complete • ${lesson.title}`}
              {status.type === 'processing' &&
                'Processing will complete automatically in a few minutes'}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
