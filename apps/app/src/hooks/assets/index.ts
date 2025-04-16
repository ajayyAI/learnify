import type {
  CourseAssetUploadRequest,
  CourseAssetUploadResponse,
} from '@/services';
import {
  confirmAssetUpload,
  createCoursePromoVideoAsset,
  createCourseThumbnailAsset,
} from '@/services';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { useMutation, useQueryClient } from '@tanstack/react-query';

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
      toast.success('Course thumbnail upload prepared successfully');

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
      toast.success('Course promo video upload prepared successfully');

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
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to confirm asset upload');
      }
      return response.data;
    },
    onSuccess: (data) => {
      toast.success('Asset upload confirmed successfully');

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
