import {
  createCourseChapter,
  deleteCourseChapter,
  getCourseChapters,
  reorderCourseChapter,
  updateCourseChapter,
} from '@/services';
import type { BaseCourseChapter } from '@/types';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export const useChapters = ({
  courseId,
  includeLessons = false,
}: { courseId: string; includeLessons?: boolean }) => {
  return useQuery({
    queryKey: ['course', courseId, 'chapters'],
    queryFn: async () => {
      const response = await getCourseChapters(courseId, { includeLessons });
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to fetch course chapters');
      }
      return response.data.items;
    },
    enabled: !!courseId,
  });
};

export const useCreateChapter = ({
  courseId,
  onSuccess,
  onError,
}: {
  courseId: string;
  onSuccess?: (chapter: BaseCourseChapter) => void;
  onError?: (error: string) => void;
}) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      title: string;
      description?: string;
      displayOrder: number;
    }) => {
      const response = await createCourseChapter(courseId, data);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to create chapter');
      }
      return response.data;
    },
    onMutate: async (newChapterData) => {
      // Cancel any outgoing queries to prevent overwriting our optimistic update
      await queryClient.cancelQueries({
        queryKey: ['course', courseId, 'chapters'],
      });

      // Snapshot the previous chapters
      const previousChapters =
        queryClient.getQueryData<BaseCourseChapter[]>([
          'course',
          courseId,
          'chapters',
        ]) || [];

      // Create the new chapter with a temporary ID
      const tempId = `temp-chapter-${Date.now()}`;
      const newChapter: BaseCourseChapter = {
        id: tempId,
        courseId,
        title: newChapterData.title,
        description: newChapterData.description || '',
        displayOrder: newChapterData.displayOrder,
        lessons: [],
      };

      // Insert the new chapter and shift subsequent chapters
      const updatedChapters = [...previousChapters]
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .reduce((acc: BaseCourseChapter[], chapter) => {
          if (chapter.displayOrder < newChapterData.displayOrder) {
            acc.push(chapter);
          } else {
            acc.push({ ...chapter, displayOrder: chapter.displayOrder + 1 });
          }
          return acc;
        }, []);
      updatedChapters.splice(newChapterData.displayOrder, 0, newChapter);

      // Renormalize display orders to ensure consecutive integers
      const finalChapters = updatedChapters.map((chapter, index) => ({
        ...chapter,
        displayOrder: index,
      }));

      // Update the cache optimistically
      queryClient.setQueryData(['course', courseId, 'chapters'], finalChapters);

      // Return context for rollback
      return { previousChapters, tempId };
    },
    onSuccess: (data, _variables, context) => {
      // Replace the temporary chapter with the server response
      queryClient.setQueryData<BaseCourseChapter[]>(
        ['course', courseId, 'chapters'],
        (old) =>
          old?.map((chapter) =>
            chapter.id === context.tempId ? data : chapter
          )
      );
      onSuccess?.(data);
    },
    onError: (error, _variables, context) => {
      // Rollback to previous state on error
      queryClient.setQueryData(
        ['course', courseId, 'chapters'],
        context?.previousChapters
      );
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to create chapter';
      toast.error(errorMessage);
      onError?.(errorMessage);
    },
    onSettled: () => {
      // Invalidate to sync with server
      queryClient.invalidateQueries({
        queryKey: ['course', courseId, 'chapters'],
      });
    },
  });
};

export const useReorderChapter = ({ courseId }: { courseId: string }) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      chapterId,
      newDisplayOrder,
    }: { chapterId: string; newDisplayOrder: number }) => {
      const response = await reorderCourseChapter(
        chapterId,
        courseId,
        newDisplayOrder
      );
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to reorder chapter');
      }
      return response.data;
    },
    onMutate: async ({ chapterId, newDisplayOrder }) => {
      // Cancel any outgoing queries to prevent overwriting our optimistic update
      await queryClient.cancelQueries({
        queryKey: ['course', courseId, 'chapters'],
      });

      // Snapshot the previous state
      const previousChapters =
        queryClient.getQueryData<BaseCourseChapter[]>([
          'course',
          courseId,
          'chapters',
        ]) || [];

      // Optimistically reorder the chapters
      if (previousChapters.length > 0) {
        const currentIndex = previousChapters.findIndex(
          (c) => c.id === chapterId
        );
        if (currentIndex === -1) return { previousChapters };

        const newChapters = [...previousChapters];
        const [movedChapter] = newChapters.splice(currentIndex, 1);
        newChapters.splice(newDisplayOrder, 0, movedChapter);

        // Update displayOrder for all chapters to reflect their new positions
        const updatedChapters = newChapters.map((chapter, index) => ({
          ...chapter,
          displayOrder: index,
        }));

        queryClient.setQueryData(
          ['course', courseId, 'chapters'],
          updatedChapters
        );
      }

      return { previousChapters };
    },
    onError: (_error, _variables, context) => {
      // Rollback to the previous state on error
      if (context?.previousChapters) {
        queryClient.setQueryData(
          ['course', courseId, 'chapters'],
          context.previousChapters
        );
      }
      toast.error('Failed to reorder chapter');
    },
    onSettled: () => {
      // Invalidate the query to refetch the latest data from the server
      queryClient.invalidateQueries({
        queryKey: ['course', courseId, 'chapters'],
      });
    },
  });
};

export const useUpdateChapter = ({ courseId }: { courseId: string }) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      chapterId: string;
      updates: Partial<{
        title: string;
        description: string;
        displayOrder: number;
      }>;
    }) => {
      const { chapterId, updates } = data;
      const response = await updateCourseChapter(chapterId, updates);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to update chapter');
      }
      return response.data;
    },
    onMutate: async (newData) => {
      const { chapterId, updates } = newData;
      await queryClient.cancelQueries({
        queryKey: ['course', courseId, 'chapters'],
      });
      const previousChapters = queryClient.getQueryData<BaseCourseChapter[]>([
        'course',
        courseId,
        'chapters',
      ]);
      queryClient.setQueryData<BaseCourseChapter[]>(
        ['course', courseId, 'chapters'],
        (old) =>
          old?.map((chapter) =>
            chapter.id === chapterId ? { ...chapter, ...updates } : chapter
          )
      );
      return { previousChapters };
    },
    onSuccess: (data) => {
      queryClient.setQueryData<BaseCourseChapter[]>(
        ['course', courseId, 'chapters'],
        (old) =>
          old?.map((chapter) => (chapter.id === data.id ? data : chapter))
      );
      queryClient.invalidateQueries({
        queryKey: ['course', courseId, 'chapters'],
      });
    },
    onError: (error, _newData, context) => {
      queryClient.setQueryData(
        ['course', courseId, 'chapters'],
        context?.previousChapters
      );
      toast.error(
        error instanceof Error ? error.message : 'Failed to update chapter'
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: ['course', courseId, 'chapters'],
      });
    },
  });
};

export const useDeleteChapter = ({
  courseId,
  onSuccess,
  onError,
}: {
  courseId: string;
  onSuccess?: () => void;
  onError?: (error: string) => void;
}) => {
  const queryClient = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: async (chapterId: string) => {
      const response = await deleteCourseChapter(chapterId);
      if (!response.success) {
        throw new Error(response.error || 'Failed to delete chapter');
      }
      return chapterId;
    },
    onMutate: async (chapterId) => {
      await queryClient.cancelQueries({
        queryKey: ['course', courseId, 'chapters'],
      });
      const previousChapters = queryClient.getQueryData<BaseCourseChapter[]>([
        'course',
        courseId,
        'chapters',
      ]);
      queryClient.setQueryData<BaseCourseChapter[]>(
        ['course', courseId, 'chapters'],
        (old) => old?.filter((chapter) => chapter.id !== chapterId)
      );
      return { previousChapters };
    },
    onSuccess: () => {
      onSuccess?.();
    },
    onError: (error, _chapterId, context) => {
      queryClient.setQueryData(
        ['course', courseId, 'chapters'],
        context?.previousChapters
      );
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to delete chapter';
      toast.error(errorMessage);
      onError?.(errorMessage);
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: ['course', courseId, 'chapters'],
      });
    },
  });

  return { mutate, isPending };
};
