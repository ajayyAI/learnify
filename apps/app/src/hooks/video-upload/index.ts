import {
  type VideoUploadRequest,
  type VideoUploadResponse,
  confirmVideoAssetUpload,
  createLessonVideoAsset,
  getLessonVideoData,
} from '@/services/video-asset-service';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

/**
 * Hook to fetch video data for a lesson
 */
export const useLessonVideoData = (lessonId: string) => {
  return useQuery({
    queryKey: ['lesson', lessonId, 'video'],
    queryFn: async () => {
      const response = await getLessonVideoData(lessonId);
      if (!response.success || !response.data) {
        // Return null instead of throwing to handle missing video gracefully
        return null;
      }
      return response.data;
    },
    enabled: !!lessonId,
    // Don't refetch too often as video processing takes time
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

/**
 * Hook to create a video upload request
 */
export const useCreateVideoAsset = () => {
  return useMutation({
    mutationFn: async (
      data: VideoUploadRequest
    ): Promise<VideoUploadResponse> => {
      const response = await createLessonVideoAsset(data);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to create video upload');
      }
      return response.data;
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : 'Failed to create video upload'
      );
    },
  });
};

/**
 * Hook to confirm a video upload
 */
export const useConfirmVideoUpload = (options?: {
  onSuccess?: (data: { assetId: string }) => void;
}) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (assetId: string) => {
      const response = await confirmVideoAssetUpload(assetId);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to confirm video upload');
      }
      return response.data;
    },
    onSuccess: (data) => {
      // Invalidate relevant queries to refresh video data
      queryClient.invalidateQueries({
        queryKey: ['lesson', data.assetId, 'video'],
      });

      // Call custom success handler if provided
      if (options?.onSuccess) {
        options.onSuccess(data);
      }
    },
    onError: (error) => {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Failed to confirm video upload'
      );
    },
  });
};

/**
 * Hook to handle the complete video upload process
 */
export const useVideoUploadProcess = (options?: {
  onUploadSuccess?: (data: VideoUploadResponse) => void;
  onConfirmSuccess?: (data: { assetId: string }) => void;
}) => {
  const createVideoAsset = useCreateVideoAsset();
  const confirmVideoUpload = useConfirmVideoUpload({
    onSuccess: options?.onConfirmSuccess,
  });

  const uploadVideo = async (
    data: VideoUploadRequest
  ): Promise<VideoUploadResponse> => {
    const uploadResponse = await createVideoAsset.mutateAsync(data);

    if (options?.onUploadSuccess) {
      options.onUploadSuccess(uploadResponse);
    }

    return uploadResponse;
  };

  const confirmUpload = async (
    assetId: string
  ): Promise<{ assetId: string }> => {
    return await confirmVideoUpload.mutateAsync(assetId);
  };

  return {
    uploadVideo,
    confirmUpload,
    isUploading: createVideoAsset.isPending,
    isConfirming: confirmVideoUpload.isPending,
    uploadError: createVideoAsset.error,
    confirmError: confirmVideoUpload.error,
  };
};
