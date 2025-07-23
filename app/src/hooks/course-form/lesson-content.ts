import { toast } from '@/components/ui/sonner';
import {
  type ContentRemovalImpact,
  type ContentRemovalResult,
  getContentRemovalImpact,
  removeLessonVideoContent,
} from '@/services/course-admin-service';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

/**
 * Hook to get content removal impact preview
 */
export function useContentRemovalImpact(courseId: string, lessonId: string) {
  return useQuery({
    queryKey: ['lesson-content', 'removal-impact', courseId, lessonId],
    queryFn: async (): Promise<ContentRemovalImpact> => {
      const response = await getContentRemovalImpact(courseId, lessonId);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to get removal impact');
      }
      return response.data;
    },
    enabled: !!courseId && !!lessonId,
    staleTime: 1000 * 30, // 30 seconds
    gcTime: 1000 * 60 * 2, // 2 minutes
  });
}

/**
 * Hook to remove lesson video content
 */
export function useRemoveLessonVideoContent(
  courseId: string,
  options?: {
    onSuccess?: (result: ContentRemovalResult) => void;
    onError?: (error: Error) => void;
  }
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (lessonId: string): Promise<ContentRemovalResult> => {
      const response = await removeLessonVideoContent(courseId, lessonId);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to remove video content');
      }
      return response.data;
    },
    onSuccess: (result) => {
      // Invalidate related queries
      queryClient.invalidateQueries({
        queryKey: ['admin', 'courses', courseId],
      });
      queryClient.invalidateQueries({
        queryKey: ['lesson-content'],
      });

      // Show success message with status change info
      if (result.statusChanged) {
        toast.success('Video content removed', {
          description: `Lesson status changed from ${result.previousStatus} to ${result.newStatus}. Students will lose access immediately.`,
          duration: 5000,
        });
      } else {
        toast.success('Video content removed successfully');
      }

      options?.onSuccess?.(result);
    },
    onError: (error: Error) => {
      toast.error('Failed to remove video content', {
        description: error.message,
        duration: 5000,
      });
      options?.onError?.(error);
    },
  });
}
