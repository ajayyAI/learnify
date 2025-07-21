import { useS3Upload } from '@/hooks/upload';
import {
  confirmAssetUpload,
  createCoursePromoVideoAsset,
  createCourseThumbnailAsset,
  deleteAsset,
} from '@/services/asset-service';
import type {
  CourseAssetUploadRequest,
  CourseAssetUploadResponse,
} from '@/types/asset';
import { useCallback, useState } from 'react';

export type AssetType = 'thumbnail' | 'promoVideo';

export interface PendingAsset {
  file: File;
  type: AssetType;
  assetId?: string;
  uploadUrl?: string;
  status:
    | 'pending'
    | 'creating'
    | 'uploading'
    | 'confirming'
    | 'ready'
    | 'error';
  error?: string;
  progress?: number;
}

export interface AssetManagerState {
  pendingAssets: Map<AssetType, PendingAsset>;
  deletedAssets: Set<string>; // Track asset IDs to be deleted
  isProcessing: boolean;
}

export interface UseAssetManagerResult {
  state: AssetManagerState;
  setPendingAsset: (type: AssetType, file: File | null) => void;
  uploadPendingAssets: (courseId: string) => Promise<{
    thumbnailId?: string;
    promoVideoId?: string;
    errors: string[];
  }>;
  clearPendingAsset: (type: AssetType) => void;
  markAssetForDeletion: (assetId: string) => void;
  deleteMarkedAssets: () => Promise<string[]>;
  reset: () => void;
}

/**
 * Asset manager for handling course thumbnail and promo video uploads
 * Manages the complete lifecycle: file selection -> asset creation -> upload -> confirmation
 */
export function useAssetManager(): UseAssetManagerResult {
  const [state, setState] = useState<AssetManagerState>({
    pendingAssets: new Map(),
    deletedAssets: new Set(),
    isProcessing: false,
  });

  const s3Upload = useS3Upload({
    autoHandleErrors: false,
    timeout: 300000, // 5 minutes for large video files
  });

  const setPendingAsset = useCallback((type: AssetType, file: File | null) => {
    setState((prev) => {
      const newPendingAssets = new Map(prev.pendingAssets);

      if (file) {
        newPendingAssets.set(type, {
          file,
          type,
          status: 'pending',
        });
      } else {
        newPendingAssets.delete(type);
      }

      return {
        ...prev,
        pendingAssets: newPendingAssets,
      };
    });
  }, []);

  const clearPendingAsset = useCallback((type: AssetType) => {
    setState((prev) => {
      const newPendingAssets = new Map(prev.pendingAssets);
      newPendingAssets.delete(type);
      return {
        ...prev,
        pendingAssets: newPendingAssets,
      };
    });
  }, []);

  const markAssetForDeletion = useCallback((assetId: string) => {
    setState((prev) => {
      const newDeletedAssets = new Set(prev.deletedAssets);
      newDeletedAssets.add(assetId);
      return {
        ...prev,
        deletedAssets: newDeletedAssets,
      };
    });
  }, []);

  const deleteMarkedAssets = useCallback(async (): Promise<string[]> => {
    const assetIds = Array.from(state.deletedAssets);
    const errors: string[] = [];

    if (assetIds.length === 0) {
      return errors;
    }

    for (const assetId of assetIds) {
      try {
        const response = await deleteAsset(assetId);
        if (!response.success) {
          errors.push(`Failed to delete asset ${assetId}: ${response.error}`);
        }
      } catch (error) {
        errors.push(
          `Failed to delete asset ${assetId}: ${error instanceof Error ? error.message : 'Unknown error'}`
        );
      }
    }

    // Clear deleted assets after attempting deletion
    setState((prev) => ({
      ...prev,
      deletedAssets: new Set(),
    }));

    return errors;
  }, [state.deletedAssets]);

  const reset = useCallback(() => {
    setState({
      pendingAssets: new Map(),
      deletedAssets: new Set(),
      isProcessing: false,
    });
  }, []);

  const createAssetRecord = useCallback(
    async (
      courseId: string,
      asset: PendingAsset
    ): Promise<CourseAssetUploadResponse | null> => {
      const request: CourseAssetUploadRequest = {
        courseId,
        fileName: asset.file.name,
        mimeType: asset.file.type,
        fileSizeBytes: asset.file.size,
        altText:
          asset.type === 'thumbnail' ? 'Course thumbnail' : 'Promotional video',
      };

      try {
        const response =
          asset.type === 'thumbnail'
            ? await createCourseThumbnailAsset(request)
            : await createCoursePromoVideoAsset(request);

        if (!response.success || !response.data) {
          throw new Error(response.error || 'Failed to create asset record');
        }

        return response.data;
      } catch (error) {
        throw new Error(
          error instanceof Error
            ? error.message
            : 'Failed to create asset record'
        );
      }
    },
    []
  );

  const uploadToS3 = useCallback(
    async (asset: PendingAsset, uploadUrl: string): Promise<void> => {
      return new Promise((resolve, reject) => {
        s3Upload.uploadToSignedUrl(asset.file, uploadUrl, {
          onProgress: (progress) => {
            setState((prev) => {
              const newPendingAssets = new Map(prev.pendingAssets);
              const currentAsset = newPendingAssets.get(asset.type);
              if (currentAsset) {
                newPendingAssets.set(asset.type, {
                  ...currentAsset,
                  progress,
                });
              }
              return { ...prev, pendingAssets: newPendingAssets };
            });
          },
          onSuccess: () => resolve(),
          onError: (error) => reject(error),
        });
      });
    },
    [s3Upload]
  );

  const confirmAsset = useCallback(async (assetId: string): Promise<void> => {
    const response = await confirmAssetUpload(assetId);
    if (!response.success) {
      throw new Error(response.error || 'Failed to confirm asset upload');
    }
  }, []);

  const updateAssetStatus = useCallback(
    (type: AssetType, updates: Partial<PendingAsset>) => {
      setState((prev) => {
        const newPendingAssets = new Map(prev.pendingAssets);
        const currentAsset = newPendingAssets.get(type);
        if (currentAsset) {
          newPendingAssets.set(type, { ...currentAsset, ...updates });
        }
        return { ...prev, pendingAssets: newPendingAssets };
      });
    },
    []
  );

  const uploadPendingAssets = useCallback(
    async (
      courseId: string
    ): Promise<{
      thumbnailId?: string;
      promoVideoId?: string;
      errors: string[];
      // biome-ignore  lint/complexity/noExcessiveCognitiveComplexity: <ex>
    }> => {
      const pendingAssets = Array.from(state.pendingAssets.values());

      if (pendingAssets.length === 0) {
        return { errors: [] };
      }

      setState((prev) => ({ ...prev, isProcessing: true }));

      const result: {
        thumbnailId?: string;
        promoVideoId?: string;
        errors: string[];
      } = { errors: [] };

      try {
        // Process each pending asset
        for (const asset of pendingAssets) {
          try {
            // Step 1: Create asset record
            updateAssetStatus(asset.type, { status: 'creating' });
            const assetRecord = await createAssetRecord(courseId, asset);

            if (!assetRecord) {
              throw new Error('Failed to create asset record');
            }

            updateAssetStatus(asset.type, {
              assetId: assetRecord.assetId,
              uploadUrl: assetRecord.uploadUrl,
              status: 'uploading',
            });

            // Step 2: Upload to S3 (or Mux for videos)
            await uploadToS3(asset, assetRecord.uploadUrl);

            // Step 3: Confirm upload (only for thumbnails, videos are handled by Mux webhook)
            if (asset.type === 'thumbnail') {
              updateAssetStatus(asset.type, { status: 'confirming' });
              await confirmAsset(assetRecord.assetId);
            }

            // Step 4: Mark as ready
            updateAssetStatus(asset.type, { status: 'ready' });

            // Store the asset ID for the course update
            if (asset.type === 'thumbnail') {
              result.thumbnailId = assetRecord.assetId;
            } else {
              result.promoVideoId = assetRecord.assetId;
            }
          } catch (error) {
            const errorMessage =
              error instanceof Error ? error.message : 'Upload failed';
            updateAssetStatus(asset.type, {
              status: 'error',
              error: errorMessage,
            });
            result.errors.push(`${asset.type}: ${errorMessage}`);
          }
        }

        return result;
      } finally {
        setState((prev) => ({ ...prev, isProcessing: false }));
      }
    },
    [
      state.pendingAssets,
      createAssetRecord,
      uploadToS3,
      confirmAsset,
      updateAssetStatus,
    ]
  );

  return {
    state,
    setPendingAsset,
    uploadPendingAssets,
    clearPendingAsset,
    markAssetForDeletion,
    deleteMarkedAssets,
    reset,
  };
}
