import { toast } from '@/components/ui/sonner';
import {
  type CourseValidationResult,
  type PublishCourseResponse,
  publishCourse,
  unpublishCourse,
  validateCourseForPublishing,
} from '@/services/course-publishing-service';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

/**
 * Hook for course publishing operations
 */
export function useCoursePublishing(courseId: string) {
  const queryClient = useQueryClient();

  // Validation query
  const validationQuery = useQuery({
    queryKey: ['admin', 'courses', courseId, 'validation'],
    queryFn: async () => {
      const response = await validateCourseForPublishing(courseId);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to validate course');
      }
      return response.data;
    },
    enabled: !!courseId,
    staleTime: 1000 * 30, // 30 seconds
    gcTime: 1000 * 60 * 5, // 5 minutes
  });

  // Publish mutation
  const publishMutation = useMutation({
    mutationFn: async (): Promise<PublishCourseResponse> => {
      const response = await publishCourse(courseId);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to publish course');
      }
      return response.data;
    },
    onSuccess: () => {
      // Invalidate related queries
      queryClient.invalidateQueries({
        queryKey: ['admin', 'courses', courseId],
      });
      queryClient.invalidateQueries({
        queryKey: ['admin', 'courses', courseId, 'validation'],
      });

      toast.success('Course published successfully!', {
        description: 'Your course is now live and available to students.',
        duration: 5000,
      });
    },
    onError: (error: Error) => {
      // Handle validation errors specifically
      if (error.message.includes('validation failed')) {
        toast.error('Course validation failed', {
          description: 'Please fix the validation errors before publishing.',
          duration: 5000,
        });
      } else {
        toast.error('Failed to publish course', {
          description: error.message,
          duration: 5000,
        });
      }
    },
  });

  // Unpublish mutation
  const unpublishMutation = useMutation({
    mutationFn: async () => {
      const response = await unpublishCourse(courseId);
      if (!response.success) {
        throw new Error(response.error || 'Failed to unpublish course');
      }
      return response.data;
    },
    onSuccess: () => {
      // Invalidate related queries
      queryClient.invalidateQueries({
        queryKey: ['admin', 'courses', courseId],
      });
      queryClient.invalidateQueries({
        queryKey: ['admin', 'courses', courseId, 'validation'],
      });

      toast.success('Course unpublished successfully!', {
        description: 'Your course has been set back to draft status.',
        duration: 5000,
      });
    },
    onError: (error: Error) => {
      toast.error('Failed to unpublish course', {
        description: error.message,
        duration: 5000,
      });
    },
  });

  return {
    // Validation
    validation: validationQuery.data,
    isValidating: validationQuery.isLoading,
    validationError: validationQuery.error,
    refetchValidation: validationQuery.refetch,

    // Publishing
    publishCourse: publishMutation.mutate,
    isPublishing: publishMutation.isPending,
    publishError: publishMutation.error,

    // Unpublishing
    unpublishCourse: unpublishMutation.mutate,
    isUnpublishing: unpublishMutation.isPending,
    unpublishError: unpublishMutation.error,
  };
}

/**
 * Hook for getting comprehensive course validation
 */
export function useCourseValidation(courseId: string) {
  return useQuery({
    queryKey: ['admin', 'courses', courseId, 'validation'],
    queryFn: async (): Promise<CourseValidationResult> => {
      const response = await validateCourseForPublishing(courseId);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to validate course');
      }
      return response.data;
    },
    enabled: !!courseId,
    staleTime: 1000 * 30, // 30 seconds
    gcTime: 1000 * 60 * 5, // 5 minutes
  });
}
