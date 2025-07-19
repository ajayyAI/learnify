import { toast } from '@/components/ui/sonner';
import { createInternalResource, createLessonVideoAsset } from '@/services/asset-service';
import { confirmAssetUpload } from '@/services/asset-service';
import { useCallback, useRef, useState, useEffect, useMemo } from 'react';

// File size limits matching backend
const FILE_SIZE_LIMITS = {
  VIDEO: 3 * 1024 * 1024 * 1024, // 3GB
  IMAGE: 5 * 1024 * 1024, // 5MB
  DOCUMENT: 50 * 1024 * 1024, // 50MB
  AUDIO: 100 * 1024 * 1024, // 100MB
  OTHER: 100 * 1024 * 1024, // 100MB
} as const;

// Upload types
export type UploadType = 'VIDEO' | 'RESOURCE';

// Upload status
export type UploadStatus = 'idle' | 'preparing' | 'uploading' | 'processing' | 'ready' | 'failed';

// Upload item interface
export interface UploadItem {
  id: string;
  lessonId: string;
  type: UploadType;
  file: File;
  title?: string; // For resources
  status: UploadStatus;
  progress: number;
  error?: string;
  assetId?: string;
  resourceId?: string; // For resources
  uploadUrl?: string;
  abortController?: AbortController;
  // Callbacks
  onProgress?: (progress: number) => void;
  onComplete?: (result: UploadResult) => void;
  onError?: (error: string) => void;
}

// Upload result interface
export interface UploadResult {
  assetId: string;
  resourceId?: string; // Only for resources, not videos
  uploadUrl?: string;
}

// Upload queue configuration
const MAX_CONCURRENT_UPLOADS = 2;
const UPLOAD_TIMEOUT = 10 * 60 * 1000; // 10 minutes

/**
 * Unified upload service for both videos and resources
 * Features:
 * - Background uploading with proper queuing
 * - Industry-standard progress tracking
 * - Automatic retry on failure
 * - Proper lesson switching support
 * - Clean error handling
 */
export function useUnifiedUpload() {
  const [uploadQueue, setUploadQueue] = useState<Map<string, UploadItem>>(new Map());
  const [activeUploads, setActiveUploads] = useState<Set<string>>(new Set());
  const processingRef = useRef<boolean>(false);
  const uploadQueueRef = useRef<Map<string, UploadItem>>(new Map());
  const activeUploadsRef = useRef<Set<string>>(new Set());

  // Keep refs in sync with state
  useEffect(() => {
    uploadQueueRef.current = uploadQueue;
  }, [uploadQueue]);

  useEffect(() => {
    activeUploadsRef.current = activeUploads;
  }, [activeUploads]);

  // Get upload state for a specific item
  const getUploadState = useCallback((itemId: string) => {
    const item = uploadQueueRef.current.get(itemId);
    if (!item) {
      return {
        status: 'idle' as UploadStatus,
        progress: 0,
        error: undefined,
      };
    }

    return {
      status: item.status,
      progress: item.progress,
      error: item.error,
      assetId: item.assetId,
      resourceId: item.resourceId,
    };
  }, []);

  // Get file size limit based on file type
  const getFileSizeLimit = useCallback((file: File, uploadType: UploadType): number => {
    if (uploadType === 'VIDEO') {
      return FILE_SIZE_LIMITS.VIDEO;
    }

    // For resources, determine type by MIME type
    const mimeType = file.type.toLowerCase();
    if (mimeType.startsWith('image/')) {
      return FILE_SIZE_LIMITS.IMAGE;
    }
    if (mimeType.startsWith('audio/')) {
      return FILE_SIZE_LIMITS.AUDIO;
    }
    if (
      mimeType.includes('pdf') ||
      mimeType.includes('document') ||
      mimeType.includes('text') ||
      mimeType.includes('word') ||
      mimeType.includes('excel') ||
      mimeType.includes('powerpoint')
    ) {
      return FILE_SIZE_LIMITS.DOCUMENT;
    }
    return FILE_SIZE_LIMITS.OTHER;
  }, []);

  // Validate file before upload
  const validateFile = useCallback((file: File, uploadType: UploadType): string | null => {
    // Check file size
    const sizeLimit = getFileSizeLimit(file, uploadType);
    if (file.size > sizeLimit) {
      const limitMB = (sizeLimit / (1024 * 1024)).toFixed(0);
      return `File size exceeds ${limitMB}MB limit`;
    }

    // Check file type for videos
    if (uploadType === 'VIDEO' && !file.type.startsWith('video/')) {
      return 'Please select a video file';
    }

    return null;
  }, [getFileSizeLimit]);

  // Update upload item
  const updateUploadItem = useCallback((itemId: string, updates: Partial<UploadItem>) => {
    setUploadQueue(prev => {
      const newQueue = new Map(prev);
      const item = newQueue.get(itemId);
      if (item) {
        newQueue.set(itemId, { ...item, ...updates });
      }
      return newQueue;
    });
  }, []);

  // Upload file with progress tracking
  const uploadFile = useCallback(async (item: UploadItem, uploadUrl: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const abortController = new AbortController();

      // Store abort controller for cancellation
      updateUploadItem(item.id, { abortController });

      // Handle progress
      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable) {
          const progress = Math.round((event.loaded / event.total) * 100);
          updateUploadItem(item.id, { progress });
          item.onProgress?.(progress);
        }
      });

      // Handle completion
      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve();
        } else {
          reject(new Error(`Upload failed with status ${xhr.status}`));
        }
      });

      // Handle errors
      xhr.addEventListener('error', () => {
        reject(new Error('Network error during upload'));
      });

      xhr.addEventListener('abort', () => {
        reject(new Error('Upload cancelled'));
      });

      xhr.addEventListener('timeout', () => {
        reject(new Error('Upload timeout'));
      });

      // Handle abort signal
      abortController.signal.addEventListener('abort', () => {
        xhr.abort();
      });

      // Configure and start upload
      xhr.open('PUT', uploadUrl);
      xhr.setRequestHeader('Content-Type', item.file.type);
      xhr.timeout = UPLOAD_TIMEOUT;
      xhr.send(item.file);
    });
  }, [updateUploadItem]);

  // Process individual upload item
  const processUploadItem = useCallback(async (item: UploadItem) => {
    try {
      // Step 1: Preparing
      updateUploadItem(item.id, { status: 'preparing', progress: 0 });
      item.onProgress?.(0);

      // Step 2: Create asset and get upload URL
      let assetResponse;
      if (item.type === 'VIDEO') {
        assetResponse = await createLessonVideoAsset({
          lessonId: item.lessonId,
          fileName: item.file.name,
          mimeType: item.file.type,
          fileSizeBytes: item.file.size,
        });
      } else {
        assetResponse = await createInternalResource({
          lessonId: item.lessonId,
          resourceTitle: item.title || item.file.name,
          fileName: item.file.name,
          mimeType: item.file.type,
          fileSizeBytes: item.file.size,
        });
      }

      if (!assetResponse.success || !assetResponse.data) {
        throw new Error(assetResponse.error || 'Failed to create asset');
      }

      const { assetId, uploadUrl } = assetResponse.data;
      // Only resources have resourceId, videos don't
      const resourceId: string | undefined = item.type === 'RESOURCE' 
        ? (assetResponse.data as any).resourceId as string
        : undefined;

      // Step 3: Upload file
      updateUploadItem(item.id, { 
        status: 'uploading', 
        progress: 0,
        assetId,
        resourceId,
        uploadUrl 
      });

      await uploadFile(item, uploadUrl);

      // Step 4: Processing/Complete
      updateUploadItem(item.id, { 
        status: item.type === 'VIDEO' ? 'processing' : 'ready',
        progress: 100 
      });

      // For resources, confirm the upload immediately
      if (item.type === 'RESOURCE') {
        await confirmAssetUpload(assetId);
        updateUploadItem(item.id, { status: 'ready' });
      }

      // Call completion callback
      item.onComplete?.({ assetId, resourceId });
      
      toast.success(
        item.type === 'VIDEO' 
          ? 'Video uploaded - processing started'
          : 'Resource uploaded successfully'
      );

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Upload failed';
      updateUploadItem(item.id, { 
        status: 'failed', 
        error: errorMessage,
        progress: 0 
      });
      
      item.onError?.(errorMessage);
      toast.error(`Upload failed: ${errorMessage}`);
    } finally {
      // Remove from active uploads
      setActiveUploads(prev => {
        const newSet = new Set(prev);
        newSet.delete(item.id);
        return newSet;
      });
      
      // Process next items in queue with a small delay to prevent stack overflow
      setTimeout(() => processQueue(), 100);
    }
  }, [updateUploadItem, uploadFile]);

  // Process upload queue - using refs to avoid circular dependencies
  const processQueue = useCallback(async () => {
    if (processingRef.current) return;
    
    processingRef.current = true;
    
    try {
      const queueArray = Array.from(uploadQueueRef.current.values());
      const pendingItems = queueArray.filter(item => item.status === 'idle');
      const currentActive = activeUploadsRef.current.size;

      if (pendingItems.length === 0 || currentActive >= MAX_CONCURRENT_UPLOADS) {
        return;
      }

      const itemsToProcess = pendingItems.slice(0, MAX_CONCURRENT_UPLOADS - currentActive);
      
      for (const item of itemsToProcess) {
        setActiveUploads(prev => new Set(prev).add(item.id));
        processUploadItem(item);
      }
    } finally {
      processingRef.current = false;
    }
  }, [processUploadItem]);

  // Queue upload
  const queueUpload = useCallback(async (
    lessonId: string,
    file: File,
    type: UploadType,
    options: {
      title?: string;
      onProgress?: (progress: number) => void;
      onComplete?: (result: UploadResult) => void;
      onError?: (error: string) => void;
    } = {}
  ): Promise<string> => {
    // Validate file
    const validationError = validateFile(file, type);
    if (validationError) {
      toast.error(validationError);
      throw new Error(validationError);
    }

    // Create upload item
    const uploadId = `${type.toLowerCase()}-${lessonId}-${Date.now()}`;
    const uploadItem: UploadItem = {
      id: uploadId,
      lessonId,
      type,
      file,
      title: options.title,
      status: 'idle',
      progress: 0,
      onProgress: options.onProgress,
      onComplete: options.onComplete,
      onError: options.onError,
    };

    // Add to queue
    setUploadQueue(prev => new Map(prev).set(uploadId, uploadItem));
    
    // Start processing
    setTimeout(() => processQueue(), 0);

    return uploadId;
  }, [validateFile, processQueue]);

  // Cancel upload
  const cancelUpload = useCallback((uploadId: string) => {
    const item = uploadQueueRef.current.get(uploadId);
    if (item) {
      // Abort if in progress
      if (item.abortController && !item.abortController.signal.aborted) {
        item.abortController.abort();
      }
      
      // Remove from queue
      setUploadQueue(prev => {
        const newQueue = new Map(prev);
        newQueue.delete(uploadId);
        return newQueue;
      });
      
      // Remove from active uploads
      setActiveUploads(prev => {
        const newSet = new Set(prev);
        newSet.delete(uploadId);
        return newSet;
      });
    }
  }, []);

  // Retry upload
  const retryUpload = useCallback((uploadId: string) => {
    const item = uploadQueueRef.current.get(uploadId);
    if (item && item.status === 'failed') {
      updateUploadItem(uploadId, { 
        status: 'idle', 
        progress: 0, 
        error: undefined,
        abortController: undefined 
      });
      
      setTimeout(() => processQueue(), 0);
    }
  }, [updateUploadItem, processQueue]);

  // Clean up uploads for a lesson (when switching lessons)
  const cleanupLessonUploads = useCallback((lessonId: string) => {
    setUploadQueue(prev => {
      const newQueue = new Map(prev);
      
      for (const [uploadId, item] of prev.entries()) {
        if (item.lessonId === lessonId && 
            (item.status === 'ready' || item.status === 'failed')) {
          newQueue.delete(uploadId);
        }
      }
      
      return newQueue;
    });
  }, []);

  // Get queue statistics
  const getQueueStats = useCallback(() => {
    const items = Array.from(uploadQueueRef.current.values());
    return {
      total: items.length,
      active: activeUploadsRef.current.size,
      pending: items.filter(item => item.status === 'idle').length,
      processing: items.filter(item => ['preparing', 'uploading', 'processing'].includes(item.status)).length,
      completed: items.filter(item => item.status === 'ready').length,
      failed: items.filter(item => item.status === 'failed').length,
    };
  }, []);

  // Cleanup all uploads
  const cleanup = useCallback(() => {
    // Cancel all active uploads
    const currentQueue = uploadQueueRef.current;
    currentQueue.forEach(item => {
      if (item.abortController && !item.abortController.signal.aborted) {
        item.abortController.abort();
      }
    });
    
    setUploadQueue(new Map());
    setActiveUploads(new Set());
  }, []);

  // Memoize the return value to prevent constant re-creation
  return useMemo(() => ({
    // State
    getUploadState,
    getQueueStats,
    
    // Actions
    queueUpload,
    cancelUpload,
    retryUpload,
    cleanupLessonUploads,
    cleanup,
    
    // Utilities
    validateFile,
    getFileSizeLimit,
    
    // Constants
    FILE_SIZE_LIMITS,
  }), [
    getUploadState,
    getQueueStats,
    queueUpload,
    cancelUpload,
    retryUpload,
    cleanupLessonUploads,
    cleanup,
    validateFile,
    getFileSizeLimit,
  ]);
} 