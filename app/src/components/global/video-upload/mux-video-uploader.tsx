'use client';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/sonner';
import { cn } from '@/lib/utils';
import { createLessonVideoAsset, deleteAsset } from '@/services/asset-service';
import MuxUploader, { MuxUploaderPause } from '@mux/mux-uploader-react';
import { CheckCircle2, Upload, Video, X } from 'lucide-react';
import type React from 'react';
import { useCallback, useId, useRef, useState } from 'react';

interface VideoUploadData {
  assetId: string;
  uploadId?: string;
  fileName: string;
  fileSize: number;
}

interface MuxVideoUploaderProps {
  lessonId: string;
  onUploadSuccess: (data: VideoUploadData) => void;
  onUploadError?: (error: Error) => void;
  onUploadProgress?: (progress: { percentage: number }) => void;
  onRemoveExisting?: () => void;
  className?: string;
  existingVideo?: {
    assetId: string;
    fileName: string;
    muxPlaybackId?: string;
  };
}

export const MuxVideoUploader: React.FC<MuxVideoUploaderProps> = ({
  lessonId,
  onUploadSuccess,
  onUploadError,
  onUploadProgress,
  onRemoveExisting,
  className = '',
  existingVideo,
}) => {
  const [currentFile, setCurrentFile] = useState<File | null>(null);
  const [isComplete, setIsComplete] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  // biome-ignore lint/suspicious/noExplicitAny: Third-party uploader instance has no type definition
  const uploaderRef = useRef<any>(null);
  const uploaderId = useId();

  // Create upload endpoint for Mux
  const createUploadEndpoint = useCallback(
    async (file?: File): Promise<string> => {
      if (!file) {
        throw new Error('No file selected');
      }

      // Basic validation
      const maxSize = 5 * 1024 * 1024 * 1024; // 5GB
      const allowedTypes = [
        'video/mp4',
        'video/quicktime',
        'video/webm',
        'video/avi',
        'video/mov',
      ];

      if (!allowedTypes.includes(file.type)) {
        throw new Error(
          'Please select a valid video file (MP4, MOV, WebM, or AVI)'
        );
      }

      if (file.size > maxSize) {
        throw new Error('Video file must be smaller than 5GB');
      }

      // Set current file for UI
      setCurrentFile(file);
      setIsComplete(false);

      try {
        const response = await createLessonVideoAsset({
          lessonId,
          fileName: file.name,
          mimeType: file.type,
          fileSizeBytes: file.size,
          altText: 'Video content for lesson',
        });

        if (!response.success || !response.data) {
          throw new Error(response.error || 'Failed to create upload URL');
        }

        return response.data.uploadUrl;
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Failed to prepare upload';
        onUploadError?.(new Error(errorMessage));
        toast.error('Upload preparation failed', {
          description: errorMessage,
        });
        throw error;
      }
    },
    [lessonId, onUploadError]
  );

  // Handle Mux native progress events
  const handleProgress = useCallback(
    (event: unknown) => {
      const percentage = Math.round((event as number) || 0);
      onUploadProgress?.({ percentage });
    },
    [onUploadProgress]
  );

  // Handle Mux native success events
  const handleSuccess = useCallback(
    (event: unknown) => {
      if (!currentFile) return;

      setIsComplete(true);

      // For Mux uploads, we typically get the upload completion
      // The actual asset ID is stored in our database during endpoint creation
      const uploadData: VideoUploadData = {
        assetId: 'processing', // Will be updated via webhooks
        uploadId: (event as string) || 'upload-complete',
        fileName: currentFile.name,
        fileSize: currentFile.size,
      };

      onUploadSuccess(uploadData);

      toast.success('Upload complete!', {
        description: 'Your video is now processing and will be ready shortly.',
      });
    },
    [currentFile, onUploadSuccess]
  );

  // Handle Mux native error events
  const handleError = useCallback(
    (event: unknown) => {
      setIsComplete(false);

      const errorMessage = (event as string) || 'Upload failed';
      onUploadError?.(new Error(errorMessage));

      toast.error('Upload failed', {
        description: errorMessage,
      });
    },
    [onUploadError]
  );

  // Handle existing video removal
  const handleRemoveExisting = useCallback(() => {
    setIsDeleteDialogOpen(true);
  }, []);

  const confirmRemoveExisting = useCallback(async () => {
    if (!existingVideo?.assetId) {
      return;
    }

    try {
      setIsDeleting(true);
      const resp = await deleteAsset(existingVideo.assetId);
      if (!resp.success) {
        throw new Error(resp.error || 'Failed to delete asset');
      }

      setCurrentFile(null);
      setIsComplete(false);
      toast.success('Video removed');
      onRemoveExisting?.();
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Deletion failed';
      toast.error(msg);
    } finally {
      setIsDeleting(false);
      setIsDeleteDialogOpen(false);
    }
  }, [existingVideo?.assetId, onRemoveExisting]);

  // Reset uploader state
  const handleStartOver = useCallback(() => {
    setCurrentFile(null);
    setIsComplete(false);
  }, []);

  // Show existing video if present
  if (existingVideo && !currentFile) {
    return (
      <div className={cn('space-y-4', className)}>
        <div className="rounded-lg border bg-card p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                <CheckCircle2 size={20} className="text-primary" />
              </div>
              <div>
                <p className="font-medium text-foreground">
                  {existingVideo.fileName}
                </p>
                <p className="text-muted-foreground text-sm">
                  Video uploaded successfully
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRemoveExisting}
              className="text-destructive hover:text-destructive"
            >
              <X size={14} className="mr-2" />
              Remove
            </Button>
          </div>
        </div>

        {/* Delete confirmation */}
        <AlertDialog
          open={isDeleteDialogOpen}
          onOpenChange={setIsDeleteDialogOpen}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove uploaded video?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete the video asset from storage. This
                action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeleting}>
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmRemoveExisting}
                disabled={isDeleting}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    );
  }

  // Show upload complete state
  if (isComplete && currentFile) {
    return (
      <div className={cn('space-y-4', className)}>
        <div className="rounded-lg border bg-card p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                <CheckCircle2 size={20} className="text-primary" />
              </div>
              <div>
                <p className="font-medium text-foreground">
                  {currentFile.name}
                </p>
                <p className="text-muted-foreground text-sm">
                  Upload complete • Processing video...
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleStartOver}
            >
              Upload Different Video
            </Button>
          </div>
        </div>

        <div className="rounded-lg border bg-card/50 p-3">
          <div className="flex items-start space-x-2">
            <Video size={14} className="mt-0.5 flex-shrink-0 text-primary" />
            <div>
              <h4 className="mb-1 font-medium text-sm">Video Processing</h4>
              <p className="text-muted-foreground text-xs">
                Your video is being processed by Mux. This typically takes a few
                minutes depending on the video length and quality.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('space-y-4', className)}>
      {/* Mux Uploader with native controls including pause/resume */}
      <div className="rounded-lg border-2 border-muted-foreground/25 border-dashed bg-background/20 p-4">
        <MuxUploader
          id={uploaderId}
          ref={uploaderRef}
          endpoint={createUploadEndpoint}
          onProgress={handleProgress}
          onSuccess={handleSuccess}
          onError={handleError}
          pausable
          dynamicChunkSize
          maxFileSize={5 * 1024 * 1024 * 1024}
          className="w-full"
        />

        {/* Controls */}
        <div className="mt-4 flex items-center gap-4">
          <MuxUploaderPause
            muxUploader={uploaderId}
            className="shrink-0 rounded-md px-3 py-1 text-sm"
          />
        </div>
      </div>

      {/* Upload instructions */}
      <div className="rounded-lg border bg-card/50 p-3">
        <div className="flex items-start space-x-2">
          <Upload size={14} className="mt-0.5 flex-shrink-0 text-primary" />
          <div>
            <h4 className="mb-1 font-medium text-sm">Upload Guidelines</h4>
            <ul className="space-y-1 text-muted-foreground text-xs">
              <li>• Supported formats: MP4, MOV, WebM, AVI</li>
              <li>• Maximum file size: 5GB</li>
              <li>• Drag & drop or click to select files</li>
              <li>• Videos are automatically processed after upload</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MuxVideoUploader;
