import {
  createChapterLesson,
  createCourseChapter,
  deleteCourseChapter,
  deleteLesson,
  getChapterLessons,
  getCourseChapters,
  updateCourseChapter,
  updateLesson,
} from '@/services';
import type { CourseChapter, CourseLesson } from '@/types/course';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { useMutation, useQuery } from '@tanstack/react-query';

/**
 * Hook for fetching course chapters
 * @param courseId - Course ID
 * @returns Query result containing chapter data
 */
export const useCourseChapters = (courseId: string) => {
  return useQuery({
    queryKey: ['course', courseId, 'chapters'],
    queryFn: async () => {
      const response = await getCourseChapters(courseId);

      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to fetch course chapters');
      }

      return response.data.items;
    },
    enabled: !!courseId,
  });
};

/**
 * Hook for creating a new course chapter
 * @param options - Course ID and optional callbacks
 * @returns Mutation function and state
 */
export const useCreateCourseChapter = ({
  courseId,
  onSuccess,
  onError,
}: {
  courseId: string;
  onSuccess?: (chapter: CourseChapter) => void;
  onError?: (error: string) => void;
}) => {
  return useMutation({
    mutationFn: async (data: {
      title: string;
      description?: string;
      displayOrder?: number;
    }) => {
      const response = await createCourseChapter(courseId, data);

      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to create chapter');
      }

      return response.data;
    },
    onSuccess: (data) => {
      toast.success('Chapter created successfully');
      onSuccess?.(data);
    },
    onError: (error) => {
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to create chapter';
      toast.error(errorMessage);
      onError?.(errorMessage);
    },
  });
};

/**
 * Hook for updating a course chapter
 * @param options - Chapter ID with optional callbacks
 * @returns Mutation function and state
 */
export const useUpdateCourseChapter = ({
  chapterId,
  onSuccess,
  onError,
}: {
  chapterId: string;
  onSuccess?: (chapter: CourseChapter) => void;
  onError?: (error: string) => void;
}) => {
  return useMutation({
    mutationFn: async (
      data: Partial<{
        title: string;
        description: string;
        displayOrder: number;
      }>
    ) => {
      const response = await updateCourseChapter(chapterId, data);

      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to update chapter');
      }

      return response.data;
    },
    onSuccess: (data) => {
      toast.success('Chapter updated successfully');
      onSuccess?.(data);
    },
    onError: (error) => {
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to update chapter';
      toast.error(errorMessage);
      onError?.(errorMessage);
    },
  });
};

/**
 * Hook for deleting a course chapter
 * @param options - Optional callbacks
 * @returns Mutation function and state
 */
export const useDeleteCourseChapter = ({
  onSuccess,
  onError,
}: {
  onSuccess?: () => void;
  onError?: (error: string) => void;
}) => {
  return useMutation({
    mutationFn: async (chapterId: string) => {
      const response = await deleteCourseChapter(chapterId);

      if (!response.success) {
        throw new Error(response.error || 'Failed to delete chapter');
      }

      return chapterId;
    },
    onSuccess: () => {
      toast.success('Chapter deleted successfully');
      onSuccess?.();
    },
    onError: (error) => {
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to delete chapter';
      toast.error(errorMessage);
      onError?.(errorMessage);
    },
  });
};

/**
 * Hook for fetching chapter lessons
 * @param chapterId - Chapter ID
 * @returns Query result containing lesson data
 */
export const useChapterLessons = (chapterId: string) => {
  return useQuery({
    queryKey: ['chapter', chapterId, 'lessons'],
    queryFn: async () => {
      const response = await getChapterLessons(chapterId);

      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to fetch chapter lessons');
      }

      return response.data.items;
    },
    enabled: !!chapterId,
  });
};

/**
 * Hook for creating a new chapter lesson
 * @param options - Chapter ID with optional callbacks
 * @returns Mutation function and state
 */
export const useCreateChapterLesson = ({
  chapterId,
  onSuccess,
  onError,
}: {
  chapterId: string;
  onSuccess?: (lesson: CourseLesson) => void;
  onError?: (error: string) => void;
}) => {
  return useMutation({
    mutationFn: async (data: {
      title: string;
      contentType: string;
      description?: string;
      content?: Record<string, unknown>;
      durationSeconds?: number;
      displayOrder?: number;
      isFreePreview?: boolean;
    }) => {
      const response = await createChapterLesson(chapterId, data);

      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to create lesson');
      }

      return response.data;
    },
    onSuccess: (data) => {
      toast.success('Lesson created successfully');
      onSuccess?.(data);
    },
    onError: (error) => {
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to create lesson';
      toast.error(errorMessage);
      onError?.(errorMessage);
    },
  });
};

/**
 * Hook for updating a lesson
 * @param options - Lesson ID with optional callbacks
 * @returns Mutation function and state
 */
export const useUpdateLesson = ({
  lessonId,
  onSuccess,
  onError,
}: {
  lessonId: string;
  onSuccess?: (lesson: CourseLesson) => void;
  onError?: (error: string) => void;
}) => {
  return useMutation({
    mutationFn: async (
      data: Partial<{
        title: string;
        contentType: string;
        description: string;
        content: Record<string, unknown>;
        durationSeconds: number;
        displayOrder: number;
        isFreePreview: boolean;
      }>
    ) => {
      const response = await updateLesson(lessonId, data);

      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to update lesson');
      }

      return response.data;
    },
    onSuccess: (data) => {
      toast.success('Lesson updated successfully');
      onSuccess?.(data);
    },
    onError: (error) => {
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to update lesson';
      toast.error(errorMessage);
      onError?.(errorMessage);
    },
  });
};

/**
 * Hook for deleting a lesson
 * @param options - Optional callbacks
 * @returns Mutation function and state
 */
export const useDeleteLesson = ({
  onSuccess,
  onError,
}: {
  onSuccess?: () => void;
  onError?: (error: string) => void;
}) => {
  return useMutation({
    mutationFn: async (lessonId: string) => {
      const response = await deleteLesson(lessonId);

      if (!response.success) {
        throw new Error(response.error || 'Failed to delete lesson');
      }

      return lessonId;
    },
    onSuccess: () => {
      toast.success('Lesson deleted successfully');
      onSuccess?.();
    },
    onError: (error) => {
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to delete lesson';
      toast.error(errorMessage);
      onError?.(errorMessage);
    },
  });
};
