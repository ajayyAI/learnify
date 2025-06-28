import { toast } from '@/components/ui/sonner';
import {
  publishLesson,
  unpublishLesson,
} from '@/services/course-admin-service';
import { useMutation, useQueryClient } from '@tanstack/react-query';

export function usePublishLesson(courseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (lessonId: string) => publishLesson(courseId, lessonId),
    onSuccess: () => {
      toast.success('Lesson published successfully!');
      return queryClient.invalidateQueries({
        queryKey: ['admin', 'courses', courseId],
      });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to publish lesson.');
    },
  });
}

export function useUnpublishLesson(courseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (lessonId: string) => unpublishLesson(courseId, lessonId),
    onSuccess: () => {
      toast.success('Lesson unpublished successfully!');
      return queryClient.invalidateQueries({
        queryKey: ['admin', 'courses', courseId],
      });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to unpublish lesson.');
    },
  });
}
