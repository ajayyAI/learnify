import type { ApiClientResponse } from '@/lib/api/types';
import type {
  CourseAssetUploadRequest,
  CourseAssetUploadResponse,
  VideoUploadRequest,
  VideoUploadResponse,
} from '@/services';
import {
  confirmAssetUpload,
  createCoursePromoVideoAsset,
  createCourseThumbnailAsset,
  createLessonVideoAsset,
  deleteAsset,
  getLessonVideoData,
  getLessonVideoPreviewData,
} from '@/services';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UseMutationResult } from '@tanstack/react-query';

const getCourseQueryKey = (courseId: string): string[] => [
  'admin',
  'course',
  courseId,
];

/**
 * Hook for uploading a course thumbnail
 */
export const useCourseThumbnailUpload = (options?: {
  onSuccess?: (data: CourseAssetUploadResponse) => void;
  onError?: (error: Error) => void;
}) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CourseAssetUploadRequest) => {
      const response = await createCourseThumbnailAsset(data);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to upload course thumbnail');
      }
      return response.data;
    },
    onSuccess: (data, variables) => {
      // Invalidate course query to refresh data after upload
      if (variables.courseId) {
        queryClient.invalidateQueries({
          queryKey: getCourseQueryKey(variables.courseId),
        });
      }

      options?.onSuccess?.(data);
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to upload course thumbnail');
      options?.onError?.(
        error instanceof Error
          ? error
          : new Error('Failed to upload course thumbnail')
      );
    },
  });
};

/**
 * Hook for uploading a course promo video
 */
export const useCoursePromoVideoUpload = (options?: {
  onSuccess?: (data: CourseAssetUploadResponse) => void;
  onError?: (error: Error) => void;
}) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CourseAssetUploadRequest) => {
      const response = await createCoursePromoVideoAsset(data);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to upload promo video');
      }
      return response.data;
    },
    onSuccess: (data, variables) => {
      // Invalidate course query to refresh data after upload
      if (variables.courseId) {
        queryClient.invalidateQueries({
          queryKey: getCourseQueryKey(variables.courseId),
        });
      }

      options?.onSuccess?.(data);
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to upload promo video');
      options?.onError?.(
        error instanceof Error
          ? error
          : new Error('Failed to upload promo video')
      );
    },
  });
};

/**
 * Hook for confirming an asset upload
 */
export const useConfirmAssetUpload = (options?: {
  onSuccess?: (data: { assetId: string }) => void;
  onError?: (error: Error) => void;
}) => {
  return useMutation({
    mutationFn: async (assetId: string) => {
      const response = await confirmAssetUpload(assetId);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to confirm asset upload');
      }
      return response.data;
    },
    onSuccess: (data) => {
      if (options?.onSuccess && data) {
        options.onSuccess(data);
      }
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to confirm asset upload');

      if (options?.onError) {
        options.onError(
          error instanceof Error
            ? error
            : new Error('Failed to confirm asset upload')
        );
      }
    },
  });
};

/**
 * Hook for confirming a course asset upload
 */
export const useConfirmCourseAssetUpload = (options?: {
  onSuccess?: (data: { assetId: string }) => void;
  onError?: (error: Error) => void;
  courseId?: string;
}) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (assetId: string) => {
      const response = await confirmAssetUpload(assetId);
      if (!response.success) {
        throw new Error(response.error || 'Failed to confirm asset upload');
      }

      return { assetId };
    },
    onSuccess: (data) => {
      // Invalidate course query if courseId is provided
      if (options?.courseId) {
        queryClient.invalidateQueries({
          queryKey: getCourseQueryKey(options.courseId),
        });
      }

      if (options?.onSuccess) {
        options.onSuccess(data);
      }
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to confirm asset upload');

      if (options?.onError) {
        options.onError(
          error instanceof Error
            ? error
            : new Error('Failed to confirm asset upload')
        );
      }
    },
  });
};

// ================
// VIDEO ASSETS
// ================

/**
 * Hook to fetch video data for a lesson
 */
export const useLessonVideoData = (
  lessonId: string,
  options?: { enabled?: boolean }
) => {
  return useQuery({
    queryKey: ['lesson', lessonId, 'video'],
    queryFn: async () => {
      const response = await getLessonVideoData(lessonId);
      if (!response.success || !response.data) {
        return null;
      }
      return response.data;
    },
    enabled: options?.enabled ?? !!lessonId,
    staleTime: 1000 * 60 * 5,
  });
};

/**
 * Hook to fetch preview video data for a lesson
 */
export const useLessonVideoPreviewData = (
  lessonId: string,
  options?: { enabled?: boolean }
) => {
  return useQuery({
    queryKey: ['lesson', lessonId, 'video', 'preview'],
    queryFn: async () => {
      const response = await getLessonVideoPreviewData(lessonId);
      if (!response.success || !response.data) {
        return null;
      }
      return response.data;
    },
    enabled: options?.enabled ?? !!lessonId,
    staleTime: 1000 * 60 * 5,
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
 * Hook to handle the complete video upload process
 */
export const useVideoUploadProcess = () => {
  const createVideoAsset = useCreateVideoAsset();

  const uploadVideo = async (
    data: VideoUploadRequest
  ): Promise<VideoUploadResponse> => {
    const uploadResponse = await createVideoAsset.mutateAsync(data);

    return uploadResponse;
  };

  return {
    uploadVideo,
    isUploading: createVideoAsset.isPending,
    uploadError: createVideoAsset.error,
  };
};

// ================
// DELETE ASSET
// ================

/**
 * Hook to delete an asset by its ID (e.g. on cancel).
 */
export function useDeleteAsset(options?: {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}): UseMutationResult<ApiClientResponse<null>, Error, string> {
  const queryClient = useQueryClient();

  return useMutation<ApiClientResponse<null>, Error, string>({
    mutationFn: deleteAsset,
    onSuccess: () => {
      toast.success('Upload canceled and asset deleted');
      options?.onSuccess?.();
      // Optionally invalidate any queries if needed
      queryClient.invalidateQueries({ queryKey: ['lesson', 'video'] });
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to delete asset');
      options?.onError?.(error);
    },
  });
}
