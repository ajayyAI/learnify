import { toast } from '@/components/ui/sonner';
import {
  confirmAssetUpload,
  createInternalResource,
  createLessonVideoAsset,
} from '@/services/asset-service';
import { useCallback, useRef, useState } from 'react';

// Upload types
export type UploadStatus =
  | 'queued'
  | 'preparing'
  | 'uploading'
  | 'completed'
  | 'failed';

export interface BaseUpload {
  id: string;
  lessonId: string;
  lessonTitle: string;
  status: UploadStatus;
  progress: number;
  error?: string;
  createdAt: number;
}

export interface VideoUpload extends BaseUpload {
  type: 'video';
  file: File;
  assetId?: string;
}

export interface ResourceUpload extends BaseUpload {
  type: 'resource';
  file: File;
  title: string;
  assetId?: string;
  resourceId?: string;
}

export type Upload = VideoUpload | ResourceUpload;

export interface UploadQueue {
  active: Upload[];
  queued: Upload[];
  completed: Upload[];
  failed: Upload[];
}

/**
 * Course-level upload manager with queue system
 * - Manages uploads across all lessons
 * - 3 concurrent upload limit with queuing
 * - Persistent state during lesson switching
 * - Callback system for upload completion
 */
export function useCourseUpload() {
  const [uploads, setUploads] = useState<Map<string, Upload>>(new Map());
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const abortControllersRef = useRef<Map<string, AbortController>>(new Map());
  const processingRef = useRef<Set<string>>(new Set());
  const completionCallbacksRef = useRef<Map<string, (upload: Upload) => void>>(
    new Map()
  );
  const MAX_CONCURRENT = 3;

  // Force refresh of components
  const forceRefresh = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  // Get upload queue state
  const getQueueState = useCallback((): UploadQueue => {
    const allUploads = Array.from(uploads.values());

    return {
      active: allUploads.filter((u) =>
        ['preparing', 'uploading'].includes(u.status)
      ),
      queued: allUploads.filter((u) => u.status === 'queued'),
      completed: allUploads.filter((u) => u.status === 'completed'),
      failed: allUploads.filter((u) => u.status === 'failed'),
    };
  }, [uploads]);

  // Update upload state
  const updateUpload = useCallback(
    (uploadId: string, updates: Partial<Upload>) => {
      setUploads((prev) => {
        const newMap = new Map(prev);
        const existing = newMap.get(uploadId);
        if (existing) {
          newMap.set(uploadId, { ...existing, ...updates } as Upload);
        }
        return newMap;
      });
      forceRefresh(); // Force UI refresh
    },
    [forceRefresh]
  );

  // Process upload queue - stable version without circular dependencies
  const processQueue = useCallback(() => {
    setUploads((currentUploads) => {
      const allUploads = Array.from(currentUploads.values());
      const active = allUploads.filter((u) =>
        ['preparing', 'uploading'].includes(u.status)
      );
      const queued = allUploads.filter((u) => u.status === 'queued');

      const availableSlots = MAX_CONCURRENT - active.length;

      if (availableSlots <= 0 || queued.length === 0) return currentUploads;

      // Start next uploads in queue, but only if not already being processed
      const toStart = queued
        .filter((upload) => !processingRef.current.has(upload.id))
        .sort((a, b) => a.createdAt - b.createdAt)
        .slice(0, availableSlots);

      if (toStart.length === 0) return currentUploads;

      // Update uploads to preparing status
      const updatedUploads = new Map(currentUploads);

      for (const upload of toStart) {
        processingRef.current.add(upload.id);
        updatedUploads.set(upload.id, {
          ...upload,
          status: 'preparing' as const,
        });

        // Process upload asynchronously
        if (upload.type === 'video') {
          processVideoUpload(upload as VideoUpload);
        } else {
          processResourceUpload(upload as ResourceUpload);
        }
      }

      return updatedUploads;
    });
  }, []);

  // Upload file with progress tracking
  const uploadFile = useCallback(
    async (uploadUrl: string, file: File, uploadId: string): Promise<void> => {
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        const abortController = new AbortController();

        abortControllersRef.current.set(uploadId, abortController);

        xhr.upload.addEventListener('progress', (event) => {
          if (event.lengthComputable) {
            const progress = Math.round((event.loaded / event.total) * 100);
            updateUpload(uploadId, { progress });
          }
        });

        xhr.addEventListener('load', () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve();
          } else {
            reject(new Error(`Upload failed with status ${xhr.status}`));
          }
        });

        xhr.addEventListener('error', () => reject(new Error('Network error')));
        xhr.addEventListener('abort', () =>
          reject(new Error('Upload cancelled'))
        );
        xhr.addEventListener('timeout', () =>
          reject(new Error('Upload timeout'))
        );

        abortController.signal.addEventListener('abort', () => xhr.abort());

        xhr.open('PUT', uploadUrl);
        xhr.setRequestHeader('Content-Type', file.type);
        xhr.timeout = 10 * 60 * 1000; // 10 minutes
        xhr.send(file);
      });
    },
    [updateUpload]
  );

  // Process video upload
  const processVideoUpload = useCallback(
    async (upload: VideoUpload) => {
      try {
        const assetResponse = await createLessonVideoAsset({
          lessonId: upload.lessonId,
          fileName: upload.file.name,
          mimeType: upload.file.type,
          fileSizeBytes: upload.file.size,
        });

        if (!assetResponse.success || !assetResponse.data) {
          throw new Error(
            assetResponse.error || 'Failed to create video asset'
          );
        }

        const { assetId, uploadUrl } = assetResponse.data;
        updateUpload(upload.id, { assetId, status: 'uploading', progress: 0 });

        await uploadFile(uploadUrl, upload.file, upload.id);

        const completedUpload = {
          ...upload,
          assetId,
          status: 'completed' as const,
          progress: 100,
        };
        updateUpload(upload.id, { status: 'completed', progress: 100 });

        // Call completion callback if registered
        const callback = completionCallbacksRef.current.get(upload.id);
        if (callback) {
          console.log(
            'Video upload completed, calling callback for:',
            upload.id
          );
          callback(completedUpload);
          completionCallbacksRef.current.delete(upload.id);
        } else {
          console.log(
            'No completion callback found for video upload:',
            upload.id
          );
        }

        toast.success(`Video uploaded successfully: ${upload.file.name}`);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Upload failed';
        updateUpload(upload.id, {
          status: 'failed',
          error: errorMessage,
          progress: 0,
        });
        toast.error(`Video upload failed: ${errorMessage}`);
      } finally {
        // Remove from processing set and cleanup
        processingRef.current.delete(upload.id);
        abortControllersRef.current.delete(upload.id);

        // Schedule next queue processing to avoid recursion
        setTimeout(() => processQueue(), 100);
      }
    },
    [updateUpload, uploadFile, processQueue]
  );

  // Process resource upload
  const processResourceUpload = useCallback(
    async (upload: ResourceUpload) => {
      try {
        const resourceResponse = await createInternalResource({
          lessonId: upload.lessonId,
          resourceTitle: upload.title,
          fileName: upload.file.name,
          mimeType: upload.file.type,
          fileSizeBytes: upload.file.size,
        });

        if (!resourceResponse.success || !resourceResponse.data) {
          throw new Error(
            resourceResponse.error || 'Failed to create resource'
          );
        }

        const { assetId, resourceId, uploadUrl } = resourceResponse.data;
        updateUpload(upload.id, {
          assetId,
          resourceId,
          status: 'uploading',
          progress: 0,
        });

        await uploadFile(uploadUrl, upload.file, upload.id);
        await confirmAssetUpload(assetId);

        const completedUpload = {
          ...upload,
          assetId,
          resourceId,
          status: 'completed' as const,
          progress: 100,
        };
        updateUpload(upload.id, { status: 'completed', progress: 100 });

        // Call completion callback if registered
        const callback = completionCallbacksRef.current.get(upload.id);
        if (callback) {
          callback(completedUpload);
          completionCallbacksRef.current.delete(upload.id);
        }

        toast.success(`Resource uploaded successfully: ${upload.title}`);
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Upload failed';
        updateUpload(upload.id, {
          status: 'failed',
          error: errorMessage,
          progress: 0,
        });
        toast.error(`Resource upload failed: ${errorMessage}`);
      } finally {
        // Remove from processing set and cleanup
        processingRef.current.delete(upload.id);
        abortControllersRef.current.delete(upload.id);

        // Schedule next queue processing to avoid recursion
        setTimeout(() => processQueue(), 100);
      }
    },
    [updateUpload, uploadFile, processQueue]
  );

  // Add video upload to queue
  const queueVideoUpload = useCallback(
    (
      lessonId: string,
      lessonTitle: string,
      file: File,
      onComplete?: (upload: Upload) => void
    ): string => {
      // Check if there's already an active video upload for this lesson
      const existingUploads = Array.from(uploads.values()).filter(
        (upload) =>
          upload.lessonId === lessonId &&
          upload.type === 'video' &&
          !['completed', 'failed'].includes(upload.status)
      );

      if (existingUploads.length > 0) {
        console.warn('Duplicate upload attempt blocked for lesson:', lessonId);
        toast.error('A video upload is already in progress for this lesson');
        throw new Error('Upload already in progress');
      }

      // Additional check for same file
      const sameFileUploads = Array.from(uploads.values()).filter(
        (upload) =>
          upload.lessonId === lessonId &&
          upload.type === 'video' &&
          upload.file.name === file.name &&
          upload.file.size === file.size &&
          !['completed', 'failed'].includes(upload.status)
      );

      if (sameFileUploads.length > 0) {
        console.warn('Same file upload attempt blocked:', file.name);
        toast.error('This file is already being uploaded');
        throw new Error('Same file already uploading');
      }

      // Generate unique upload ID with additional entropy
      const uploadId = `video-${lessonId}-${Date.now()}-${Math.random().toString(36).substring(2, 11)}-${file.size}`;

      // Validate file
      if (file.size > 3 * 1024 * 1024 * 1024) {
        toast.error('File size exceeds 3GB limit');
        throw new Error('File too large');
      }

      if (!file.type.startsWith('video/')) {
        toast.error('Please select a video file');
        throw new Error('Invalid file type');
      }

      const upload: VideoUpload = {
        id: uploadId,
        type: 'video',
        lessonId,
        lessonTitle,
        file,
        status: 'queued',
        progress: 0,
        createdAt: Date.now(),
      };

      setUploads((prev) => new Map(prev).set(uploadId, upload));

      // Register completion callback
      if (onComplete) {
        completionCallbacksRef.current.set(uploadId, onComplete);
      }

      // Schedule queue processing
      setTimeout(() => processQueue(), 50);

      return uploadId;
    },
    [uploads, processQueue]
  );

  // Add resource upload to queue
  const queueResourceUpload = useCallback(
    (
      lessonId: string,
      lessonTitle: string,
      file: File,
      title: string,
      onComplete?: (upload: Upload) => void
    ): string => {
      // Generate unique upload ID with additional entropy
      const uploadId = `resource-${lessonId}-${Date.now()}-${Math.random().toString(36).substring(2, 11)}-${file.size}`;

      const upload: ResourceUpload = {
        id: uploadId,
        type: 'resource',
        lessonId,
        lessonTitle,
        file,
        title,
        status: 'queued',
        progress: 0,
        createdAt: Date.now(),
      };

      setUploads((prev) => new Map(prev).set(uploadId, upload));

      // Register completion callback
      if (onComplete) {
        completionCallbacksRef.current.set(uploadId, onComplete);
      }

      // Schedule queue processing
      setTimeout(() => processQueue(), 50);

      return uploadId;
    },
    [processQueue]
  );

  // Cancel upload
  const cancelUpload = useCallback(
    (uploadId: string) => {
      const abortController = abortControllersRef.current.get(uploadId);
      if (abortController) {
        abortController.abort();
        abortControllersRef.current.delete(uploadId);
      }

      // Remove from processing set and callbacks
      processingRef.current.delete(uploadId);
      completionCallbacksRef.current.delete(uploadId);

      setUploads((prev) => {
        const newMap = new Map(prev);
        newMap.delete(uploadId);
        return newMap;
      });

      // Schedule queue processing after cancellation
      setTimeout(() => processQueue(), 100);
    },
    [processQueue]
  );

  // Get uploads for specific lesson
  const getLessonUploads = useCallback(
    (lessonId: string): Upload[] => {
      return Array.from(uploads.values()).filter(
        (upload) => upload.lessonId === lessonId
      );
    },
    [uploads, refreshTrigger]
  ); // Include refreshTrigger to force updates

  // Get upload by ID
  const getUpload = useCallback(
    (uploadId: string): Upload | null => {
      return uploads.get(uploadId) || null;
    },
    [uploads]
  );

  // Cleanup all uploads
  const cleanup = useCallback(() => {
    abortControllersRef.current.forEach((controller) => controller.abort());
    abortControllersRef.current.clear();
    processingRef.current.clear();
    completionCallbacksRef.current.clear();
    setUploads(new Map());
  }, []);

  return {
    // Actions
    queueVideoUpload,
    queueResourceUpload,
    cancelUpload,
    cleanup,

    // State
    getQueueState,
    getLessonUploads,
    getUpload,
    uploads: Array.from(uploads.values()),
    refreshTrigger, // Expose refresh trigger for debugging
  };
}
