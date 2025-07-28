import { toast } from '@/components/ui/sonner';
import {
  publishLesson,
  unpublishLesson,
} from '@/services/course-admin-service';
import { PublishStatus } from '@/types';
import type { CourseResponse } from '@/types/course-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';

export function usePublishLesson(courseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (lessonId: string) => publishLesson(courseId, lessonId),
    onMutate: async (lessonId: string) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({
        queryKey: ['admin', 'courses', courseId],
      });

      // Snapshot the previous value
      const previousCourse = queryClient.getQueryData<CourseResponse>([
        'admin',
        'courses',
        courseId,
      ]);

      // Only proceed if we have course data
      if (previousCourse) {
        // Optimistically update the lesson status
        queryClient.setQueryData<CourseResponse>(
          ['admin', 'courses', courseId],
          {
            ...previousCourse,
            chapters: previousCourse.chapters.map((chapter) => ({
              ...chapter,
              lessons: chapter.lessons.map((lesson) =>
                lesson.id === lessonId
                  ? { ...lesson, status: PublishStatus.PUBLISHED }
                  : lesson
              ),
            })),
          }
        );
      }

      // Return a context object with the snapshotted value
      return previousCourse ? { previousCourse } : undefined;
    },
    onSuccess: () => {
      toast.success('Lesson published successfully!');
      return queryClient.invalidateQueries({
        queryKey: ['admin', 'courses', courseId],
      });
    },
    onError: (
      error: Error,
      _lessonId: string,
      context?: { previousCourse: CourseResponse }
    ) => {
      // If the mutation fails, use the context returned from onMutate to roll back
      if (context?.previousCourse) {
        queryClient.setQueryData(
          ['admin', 'courses', courseId],
          context.previousCourse
        );
      }
      toast.error(error.message || 'Failed to publish lesson.');
    },
  });
}

export function useUnpublishLesson(courseId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (lessonId: string) => unpublishLesson(courseId, lessonId),
    onMutate: async (lessonId: string) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({
        queryKey: ['admin', 'courses', courseId],
      });

      // Snapshot the previous value
      const previousCourse = queryClient.getQueryData<CourseResponse>([
        'admin',
        'courses',
        courseId,
      ]);

      // Only proceed if we have course data
      if (previousCourse) {
        // Optimistically update the lesson status
        queryClient.setQueryData<CourseResponse>(
          ['admin', 'courses', courseId],
          {
            ...previousCourse,
            chapters: previousCourse.chapters.map((chapter) => ({
              ...chapter,
              lessons: chapter.lessons.map((lesson) =>
                lesson.id === lessonId
                  ? { ...lesson, status: PublishStatus.DRAFT }
                  : lesson
              ),
            })),
          }
        );
      }

      // Return a context object with the snapshotted value
      return previousCourse ? { previousCourse } : undefined;
    },
    onSuccess: () => {
      toast.success('Lesson unpublished successfully!');
      return queryClient.invalidateQueries({
        queryKey: ['admin', 'courses', courseId],
      });
    },
    onError: (
      error: Error,
      _lessonId: string,
      context?: { previousCourse: CourseResponse }
    ) => {
      // If the mutation fails, use the context returned from onMutate to roll back
      if (context?.previousCourse) {
        queryClient.setQueryData(
          ['admin', 'courses', courseId],
          context.previousCourse
        );
      }
      toast.error(error.message || 'Failed to unpublish lesson.');
    },
  });
}
