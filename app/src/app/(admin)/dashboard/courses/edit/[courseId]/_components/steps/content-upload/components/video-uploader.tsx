'use client';

import { VideoPlayer } from '@/components/global/video-player';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FileUpload, FileUploadDropzone, FileUploadTrigger } from '@/components/ui/file-upload';
import { Progress } from '@/components/ui/progress';
import { toast } from '@/components/ui/sonner';
import { useDeleteAsset } from '@/hooks/assets';
import type { Lesson } from '@/hooks/course-form/schema';
import { useUnifiedUpload } from '@/hooks/upload/use-unified-upload';
import { cn } from '@/lib/utils';
import { 
  CheckCircle, 
  Loader2, 
  RefreshCw, 
  Trash2, 
  Upload, 
  Video, 
  X 
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

interface VideoUploaderProps {
  lesson: Lesson;
  onContentUpdate: (content: Lesson['content']) => void;
}

export function VideoUploader({ lesson, onContentUpdate }: VideoUploaderProps) {
  const uploadService = useUnifiedUpload();
  const deleteAssetMutation = useDeleteAsset();
  const [uploadId, setUploadId] = useState<string | null>(null);

  // Get current upload state
  const uploadState = uploadId ? uploadService.getUploadState(uploadId) : null;
  const videoContent = lesson.content?.contentType === 'VIDEO' ? lesson.content : null;

  // Clean up upload state on unmount
  useEffect(() => {
    return () => {
      if (uploadId) {
        uploadService.cleanupLessonUploads(lesson.id || '');
      }
    };
  }, [uploadId, lesson.id, uploadService]);

  // Handle file selection
  const handleFileSelect = useCallback(async (files: File[]) => {
    const file = files[0];
    if (!file || !lesson.id) return;

    try {
      const newUploadId = await uploadService.queueUpload(
        lesson.id,
        file,
        'VIDEO',
        {
          onComplete: (result) => {
            // Update lesson content with the new asset
            onContentUpdate({
              contentType: 'VIDEO',
              mediaAssetId: result.assetId,
              processingStatus: 'PROCESSING',
            });
            
            // Clear upload state after successful completion
            setTimeout(() => {
              setUploadId(null);
            }, 2000);
          },
          onError: (error) => {
            toast.error(`Upload failed: ${error}`);
          },
        }
      );

      setUploadId(newUploadId);
    } catch (error) {
      // Error already handled by upload service
    }
  }, [lesson.id, uploadService, onContentUpdate]);

  // Handle upload cancellation
  const handleCancel = useCallback(() => {
    if (uploadId) {
      uploadService.cancelUpload(uploadId);
      setUploadId(null);
    }
  }, [uploadId, uploadService]);

  // Handle upload retry
  const handleRetry = useCallback(() => {
    if (uploadId) {
      uploadService.retryUpload(uploadId);
    }
  }, [uploadId, uploadService]);

  // Handle video removal
  const handleRemoveVideo = useCallback(async () => {
    if (!videoContent?.mediaAssetId) return;

    try {
      await deleteAssetMutation.mutateAsync(videoContent.mediaAssetId);
      onContentUpdate(undefined);
      
      // Clear upload state
      if (uploadId) {
        uploadService.cancelUpload(uploadId);
        setUploadId(null);
      }
      
      toast.success('Video removed successfully');
    } catch (error) {
      toast.error('Failed to remove video');
    }
  }, [videoContent?.mediaAssetId, deleteAssetMutation, onContentUpdate, uploadId, uploadService]);

  // Determine current status
  const getStatus = () => {
    // Priority 1: Active upload
    if (uploadState && uploadState.status !== 'idle') {
      return {
        type: uploadState.status,
        progress: uploadState.progress,
        error: uploadState.error,
        canDelete: uploadState.status === 'failed',
        canRetry: uploadState.status === 'failed',
        canCancel: ['preparing', 'uploading'].includes(uploadState.status),
      };
    }

    // Priority 2: Server content
    if (videoContent?.mediaAssetId) {
      const processingStatus = videoContent.processingStatus;
      return {
        type: processingStatus === 'READY' ? 'ready' : 'processing',
        progress: processingStatus === 'READY' ? 100 : 50,
        error: undefined,
        canDelete: true,
        canRetry: false,
        canCancel: false,
      };
    }

    // Priority 3: Empty state
    return {
      type: 'empty',
      progress: 0,
      error: undefined,
      canDelete: false,
      canRetry: false,
      canCancel: false,
    };
  };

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
            maxSize={uploadService.FILE_SIZE_LIMITS.VIDEO}
          >
            <FileUploadDropzone className="border-2 border-dashed border-muted-foreground/25 p-8 transition-colors hover:border-primary/50 hover:bg-muted/25">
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
              {status.type === 'preparing' && 'Preparing upload...'}
              {status.type === 'uploading' && 'Uploading video...'}
              {status.type === 'failed' && 'Upload failed'}
            </CardDescription>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Status Badge */}
            <Badge 
              variant={
                status.type === 'ready' ? 'default' :
                status.type === 'failed' ? 'destructive' :
                'secondary'
              }
            >
              {status.type === 'ready' && <CheckCircle size={12} className="mr-1" />}
              {status.type === 'failed' && <X size={12} className="mr-1" />}
              {['preparing', 'uploading', 'processing'].includes(status.type) && 
                <Loader2 size={12} className="mr-1 animate-spin" />
              }
              
              {status.type === 'ready' && 'Ready'}
              {status.type === 'failed' && 'Failed'}
              {status.type === 'preparing' && 'Preparing'}
              {status.type === 'uploading' && `${status.progress}%`}
              {status.type === 'processing' && 'Processing'}
            </Badge>

            {/* Action Buttons */}
            {status.canCancel && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleCancel}
                className="h-8 w-8 p-0"
              >
                <X size={16} />
              </Button>
            )}
            
            {status.canRetry && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleRetry}
                className="h-8 w-8 p-0"
              >
                <RefreshCw size={16} />
              </Button>
            )}
            
            {status.canDelete && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleRemoveVideo}
                disabled={deleteAssetMutation.isPending}
                className="h-8 w-8 p-0 text-destructive hover:text-destructive"
              >
                <Trash2 size={16} />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Progress Bar */}
        {status.type === 'uploading' && (
          <Progress value={status.progress} className="h-2" />
        )}

        {/* Error Message */}
        {status.error && (
          <div className="rounded-md border border-destructive/20 bg-destructive/5 p-3">
            <p className="text-sm text-destructive">{status.error}</p>
          </div>
        )}

        {/* Video Preview */}
        {status.type === 'ready' && videoContent?.videoPlaybackData && (
          <div className="aspect-video w-full overflow-hidden rounded-lg border bg-muted">
            <VideoPlayer
              playbackId={videoContent.videoPlaybackData.playbackId}
              title={lesson.title}
              playbackToken={videoContent.videoPlaybackData.tokens?.playback?.token}
              thumbnailToken={videoContent.videoPlaybackData.tokens?.thumbnail?.token}
              autoPlay={false}
              onError={(error: Error) => {
                console.error('Video preview error:', error);
              }}
              style={{ width: '100%', height: '100%' }}
            />
          </div>
        )}

        {/* Status Icon and Message */}
        <div className="flex items-start space-x-3">
          <div className={cn(
            "flex h-10 w-10 items-center justify-center rounded-full",
            status.type === 'ready' ? 'bg-green-100' :
            status.type === 'failed' ? 'bg-destructive/10' :
            'bg-muted'
          )}>
            {status.type === 'ready' && <CheckCircle size={20} className="text-green-600" />}
            {status.type === 'failed' && <X size={20} className="text-destructive" />}
            {status.type === 'preparing' && <Upload size={20} className="text-muted-foreground" />}
            {status.type === 'uploading' && <Upload size={20} className="text-blue-600" />}
            {status.type === 'processing' && <Video size={20} className="text-orange-600" />}
          </div>
          
          <div className="flex-1 space-y-1">
            <p className="font-medium text-sm">
              {status.type === 'ready' && 'Video processed successfully'}
              {status.type === 'failed' && 'Upload failed'}
              {status.type === 'preparing' && 'Getting ready to upload'}
              {status.type === 'uploading' && 'Uploading to cloud storage'}
              {status.type === 'processing' && 'Video is being processed'}
            </p>
            
            <p className="text-muted-foreground text-xs">
              {status.type === 'ready' && 'Your video is ready and available to students'}
              {status.type === 'failed' && 'Please try uploading again or contact support'}
              {status.type === 'preparing' && 'Setting up secure upload connection'}
              {status.type === 'uploading' && `${status.progress}% complete • ${lesson.title}`}
              {status.type === 'processing' && 'Processing will complete automatically in a few minutes'}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
} 