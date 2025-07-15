import { toast } from '@/components/ui/sonner';
import { createLessonVideoAsset } from '@/services/asset-service';
import { useCallback, useRef, useState } from 'react';

export interface VideoUploadState {
  status:
    | 'idle'
    | 'preparing'
    | 'uploading'
    | 'processing'
    | 'success'
    | 'error';
  progress: number;
  error?: string;
  fileName?: string;
  assetId?: string;
}

interface UploadTask {
  lessonId: string;
  file: File;
  resolve: (assetId: string) => void;
  reject: (error: Error) => void;
}

/**
 * Industry-standard video upload service with proper queuing and concurrency control
 */
export function useVideoUploadService() {
  const [uploadStates, setUploadStates] = useState<
    Map<string, VideoUploadState>
  >(new Map());

  // Upload queue management
  const queueRef = useRef<UploadTask[]>([]);
  const activeUploadsRef = useRef<Map<string, AbortController>>(new Map());
  const maxConcurrentUploads = 2; // Industry standard: 2-3 concurrent uploads

  // Get upload state for a lesson
  const getUploadState = useCallback(
    (lessonId: string): VideoUploadState => {
      return uploadStates.get(lessonId) || { status: 'idle', progress: 0 };
    },
    [uploadStates]
  );

  // Update upload state
  const updateUploadState = useCallback(
    (lessonId: string, update: Partial<VideoUploadState>) => {
      setUploadStates((prev) => {
        const current = prev.get(lessonId) || { status: 'idle', progress: 0 };
        const newMap = new Map(prev);
        newMap.set(lessonId, { ...current, ...update });
        return newMap;
      });
    },
    []
  );

  // Process upload queue
  /*  biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation> */
  const processQueue = useCallback(async () => {
    const activeCount = activeUploadsRef.current.size;

    if (activeCount >= maxConcurrentUploads || queueRef.current.length === 0) {
      return;
    }

    const task = queueRef.current.shift();
    if (!task) return;

    const { lessonId, file, resolve, reject } = task;
    const abortController = new AbortController();
    activeUploadsRef.current.set(lessonId, abortController);

    try {
      // Step 1: Prepare upload
      updateUploadState(lessonId, {
        status: 'preparing',
        progress: 0,
        fileName: file.name,
      });

      const assetResponse = await createLessonVideoAsset({
        lessonId,
        fileName: file.name,
        mimeType: file.type,
        fileSizeBytes: file.size,
      });

      if (!assetResponse.success || !assetResponse.data) {
        throw new Error(assetResponse.error || 'Failed to prepare upload');
      }

      const { assetId, uploadUrl } = assetResponse.data;

      // Step 2: Upload to S3
      updateUploadState(lessonId, {
        status: 'uploading',
        progress: 0,
        assetId,
      });

      await new Promise<void>((uploadResolve, uploadReject) => {
        const xhr = new XMLHttpRequest();

        xhr.upload.addEventListener('progress', (event) => {
          if (event.lengthComputable) {
            const progress = Math.round((event.loaded / event.total) * 100);
            updateUploadState(lessonId, { progress });
          }
        });

        xhr.addEventListener('load', () => {
          if (xhr.status === 200) {
            uploadResolve();
          } else {
            uploadReject(new Error(`Upload failed with status ${xhr.status}`));
          }
        });

        xhr.addEventListener('error', () => {
          uploadReject(new Error('Network error during upload'));
        });

        xhr.addEventListener('abort', () => {
          uploadReject(new Error('Upload cancelled'));
        });

        abortController.signal.addEventListener('abort', () => {
          xhr.abort();
        });

        xhr.open('PUT', uploadUrl);
        xhr.setRequestHeader('Content-Type', file.type);
        xhr.send(file);
      });

      // Step 3: Mark as processing
      updateUploadState(lessonId, {
        status: 'processing',
        progress: 100,
      });

      resolve(assetId);
      toast.success('Upload completed - video is processing');
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Upload failed';

      updateUploadState(lessonId, {
        status: 'error',
        progress: 0,
        error: errorMessage,
      });

      reject(error instanceof Error ? error : new Error(errorMessage));
      toast.error(`Upload failed: ${errorMessage}`);
    } finally {
      activeUploadsRef.current.delete(lessonId);
      // Process next item in queue
      setTimeout(processQueue, 100);
    }
  }, [updateUploadState]);

  // Start upload (adds to queue)
  const startUpload = useCallback(
    async (lessonId: string, file: File): Promise<string> => {
      // Check if already uploading
      const currentState = getUploadState(lessonId);
      if (
        currentState.status === 'uploading' ||
        currentState.status === 'preparing'
      ) {
        throw new Error('Upload already in progress for this lesson');
      }

      // Validate file
      if (!file.type.startsWith('video/')) {
        throw new Error('Please select a video file');
      }

      if (file.size > 5 * 1024 * 1024 * 1024) {
        // 5GB limit
        throw new Error('Video file must be less than 5GB');
      }

      return new Promise((resolve, reject) => {
        queueRef.current.push({ lessonId, file, resolve, reject });
        processQueue();
      });
    },
    [getUploadState, processQueue]
  );

  // Cancel upload
  const cancelUpload = useCallback((lessonId: string) => {
    // Remove from queue if not started
    queueRef.current = queueRef.current.filter(
      (task) => task.lessonId !== lessonId
    );

    // Abort if currently uploading
    const controller = activeUploadsRef.current.get(lessonId);
    if (controller) {
      controller.abort();
      activeUploadsRef.current.delete(lessonId);
    }

    // Clear state
    setUploadStates((prev) => {
      const newMap = new Map(prev);
      newMap.delete(lessonId);
      return newMap;
    });

    toast.info('Upload cancelled');
  }, []);

  // Clear upload state (for completed/failed uploads)
  const clearUpload = useCallback((lessonId: string) => {
    setUploadStates((prev) => {
      const newMap = new Map(prev);
      newMap.delete(lessonId);
      return newMap;
    });
  }, []);

  // Clean up inactive upload states (for lesson switching)
  const cleanupInactiveUploads = useCallback((activeLessonId: string) => {
    setUploadStates((prev) => {
      const newMap = new Map(prev);

      // Keep only active uploads and the current lesson
      for (const [lessonId, state] of prev.entries()) {
        const isActiveUpload = activeUploadsRef.current.has(lessonId);
        const isCurrentLesson = lessonId === activeLessonId;
        const isInProgress =
          state.status === 'uploading' || state.status === 'preparing';

        // Remove states that are not active, not current lesson, and not in progress
        if (!isActiveUpload && !isCurrentLesson && !isInProgress) {
          newMap.delete(lessonId);
        }
      }

      return newMap;
    });
  }, []);

  // Cleanup on unmount
  const cleanup = useCallback(() => {
    // Cancel all active uploads
    activeUploadsRef.current.forEach((controller) => controller.abort());
    activeUploadsRef.current.clear();
    queueRef.current = [];
  }, []);

  return {
    getUploadState,
    startUpload,
    cancelUpload,
    clearUpload,
    cleanupInactiveUploads,
    cleanup,
    // Queue info for debugging
    getQueueInfo: () => ({
      queued: queueRef.current.length,
      active: activeUploadsRef.current.size,
    }),
  };
}
