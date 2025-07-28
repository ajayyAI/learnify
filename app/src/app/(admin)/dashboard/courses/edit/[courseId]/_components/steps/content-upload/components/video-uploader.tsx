'use client';

import { VideoPlayer } from '@/components/global/video-player';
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
import { useRemoveLessonVideoContent } from '@/hooks/course-form/lesson-content';
import type { Lesson } from '@/hooks/course-form/schema';
import { cn } from '@/lib/utils';
import { useCourseUploadContext } from '@/providers/course-upload-provider';
import {
  Check,
  Clock,
  RefreshCw,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { ContentRemovalDialog } from './content-removal-dialog';
import { StatusBadge, type StatusType } from './status-badge';
import { VideoReplacementDialog } from './video-replacement-dialog';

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
  courseId: string;
  onContentUpdate: (content: Lesson['content']) => void;
}

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: Complex video upload status logic with multiple state checks
export function VideoUploader({
  lesson,
  courseId,
  onContentUpdate,
}: VideoUploaderProps) {
  const { queueVideoUpload, getLessonUploads } = useCourseUploadContext();
  const removeVideoContentMutation = useRemoveLessonVideoContent(courseId);
  const [showRemovalDialog, setShowRemovalDialog] = useState(false);
  const [showReplacementDialog, setShowReplacementDialog] = useState(false);
  const [pendingReplacementFile, setPendingReplacementFile] =
    useState<File | null>(null);

  const currentLessonId = lesson.id || '';

  // Get video uploads for this specific lesson
  const lessonUploads = getLessonUploads(currentLessonId).filter(
    (upload) => upload.lessonId === currentLessonId && upload.type === 'video'
  );

  // Find active video upload for this lesson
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

      // Validate lesson state
      if (lesson.id.startsWith('lesson-')) {
        toast.error(
          'Please save the curriculum first before uploading content'
        );
        return;
      }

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
        // biome-ignore lint/suspicious/noConsole: Error logging for upload debugging
        console.error('Upload queue error:', error);
      }
    },
    [lesson.id, lesson.title, queueVideoUpload, currentUpload, onContentUpdate]
  );

  // Handle video removal
  const handleRemoveVideo = useCallback(() => {
    if (!lesson.id) return;

    removeVideoContentMutation.mutate(lesson.id, {
      onSuccess: () => {
        // Clear the content in the form
        onContentUpdate(undefined);
      },
    });
  }, [lesson.id, removeVideoContentMutation, onContentUpdate]);

  // Handle video replacement file selection
  const handleReplaceVideoFileSelect = useCallback(
    (files: File[]) => {
      const file = files[0];
      if (!file || !lesson.id) return;

      // Validate lesson state
      if (lesson.id.startsWith('lesson-')) {
        toast.error(
          'Please save the curriculum first before uploading content'
        );
        return;
      }

      if (currentUpload) {
        toast.error('An upload is already in progress for this lesson');
        return;
      }

      // Store the file and show confirmation dialog
      setPendingReplacementFile(file);
      setShowReplacementDialog(true);
    },
    [lesson.id, currentUpload]
  );

  // Handle confirmed video replacement
  const handleConfirmReplacement = useCallback(async () => {
    if (!pendingReplacementFile || !lesson.id) return;

    try {
      queueVideoUpload(
        lesson.id,
        lesson.title,
        pendingReplacementFile,
        (completedUpload) => {
          // Handle upload completion
          if (completedUpload.type === 'video' && completedUpload.assetId) {
            onContentUpdate({
              contentType: 'VIDEO',
              mediaAssetId: completedUpload.assetId,
              processingStatus: 'PROCESSING',
            });
          }
        }
      );
      toast.success('Video replacement queued');
      setPendingReplacementFile(null);
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: Error logging for upload debugging
      console.error('Upload queue error:', error);
    }
  }, [
    lesson.id,
    lesson.title,
    pendingReplacementFile,
    queueVideoUpload,
    onContentUpdate,
  ]);

  // Helper functions for status determination
  const getEmptyStatus = useCallback(
    (): UploadStatus => ({
      type: 'empty',
      progress: 0,
      error: undefined,
      canDelete: false,
      canCancel: false,
    }),
    []
  );

  // biome-ignore lint/suspicious/noExplicitAny: Upload object from context is not strictly typed
  const getUploadStatus = useCallback((upload: any): UploadStatus => {
    return {
      type: upload.status,
      progress: upload.progress,
      error: upload.error,
      canDelete: upload.status === 'failed',
      canCancel: ['queued', 'preparing', 'uploading'].includes(upload.status),
    };
  }, []);

  const getServerContentStatus = useCallback(
    (content: VideoContent): UploadStatus => {
      // Video is ready if we have playback data
      if (content.videoPlaybackData?.playbackId) {
        return {
          type: 'ready',
          progress: 100,
          error: undefined,
          canDelete: true,
          canCancel: false,
        };
      }

      // No media asset means empty state
      if (!content.mediaAssetId) {
        return {
          type: 'empty',
          progress: 0,
          error: undefined,
          canDelete: false,
          canCancel: false,
        };
      }

      // Validate content ownership to prevent cross-lesson contamination
      const hasCompletedUpload = lessonUploads.some(
        (upload) =>
          upload.type === 'video' &&
          upload.status === 'completed' &&
          upload.assetId === content.mediaAssetId
      );

      const hasActiveUpload = lessonUploads.some(
        (upload) =>
          upload.type === 'video' &&
          !['completed', 'failed'].includes(upload.status)
      );

      // Only show processing status if we have evidence this content belongs to this lesson
      if (!hasCompletedUpload && !hasActiveUpload) {
        return {
          type: 'empty',
          progress: 0,
          error: undefined,
          canDelete: false,
          canCancel: false,
        };
      }

      // Handle processing status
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

      // Default to processing
      return {
        type: 'processing',
        progress: processingStatus === 'PROCESSING' ? 75 : 25,
        error: undefined,
        canDelete: true,
        canCancel: false,
      };
    },
    [lessonUploads]
  );

  // Determine current status with proper priority
  const status = useMemo(() => {
    if (!currentLessonId) return getEmptyStatus();

    // Active upload takes priority
    if (currentUpload) {
      return getUploadStatus(currentUpload);
    }

    // Check server content
    if (videoContent) {
      const serverStatus = getServerContentStatus(videoContent);
      if (serverStatus.type !== 'empty') {
        return serverStatus;
      }
    }

    // Default to empty state
    return getEmptyStatus();
  }, [
    currentUpload,
    videoContent,
    currentLessonId,
    getUploadStatus,
    getServerContentStatus,
    getEmptyStatus,
  ]);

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
              <div className="flex items-center gap-1">
                {/* Replace Video Button */}
                <FileUpload
                  onAccept={handleReplaceVideoFileSelect}
                  accept="video/*"
                  maxFiles={1}
                  maxSize={3 * 1024 * 1024 * 1024} // 3GB
                >
                  <FileUploadTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-blue-600 hover:text-blue-700"
                      title="Replace video"
                    >
                      <RefreshCw size={16} />
                    </Button>
                  </FileUploadTrigger>
                </FileUpload>

                {/* Remove Video Button */}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                  onClick={() => setShowRemovalDialog(true)}
                  title="Remove video"
                >
                  <Trash2 size={16} />
                </Button>
              </div>
            )}

            {/* Content Removal Dialog */}
            <ContentRemovalDialog
              open={showRemovalDialog}
              onOpenChange={setShowRemovalDialog}
              courseId={courseId}
              lessonId={lesson.id || ''}
              lessonTitle={lesson.title}
              onConfirm={handleRemoveVideo}
              isRemoving={removeVideoContentMutation.isPending}
            />

            {/* Video Replacement Dialog */}
            <VideoReplacementDialog
              open={showReplacementDialog}
              onOpenChange={(open) => {
                setShowReplacementDialog(open);
                if (!open) {
                  setPendingReplacementFile(null);
                }
              }}
              lessonTitle={lesson.title}
              fileName={pendingReplacementFile?.name || ''}
              onConfirm={handleConfirmReplacement}
              isReplacing={false}
            />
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
                // biome-ignore lint/suspicious/noConsole: Error logging for video player debugging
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
