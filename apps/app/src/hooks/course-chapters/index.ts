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

  const { mutate, isPending } = useMutation({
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
    onMutate: async (newData) => {
      await queryClient.cancelQueries({
        queryKey: ['course', courseId, 'chapters'],
      });
      const previousChapters = queryClient.getQueryData<BaseCourseChapter[]>([
        'course',
        courseId,
        'chapters',
      ]);
      const optimisticChapter: BaseCourseChapter = {
        id: `temp-${Date.now()}`,
        courseId,
        title: newData.title,
        description: newData.description || '',
        displayOrder: newData.displayOrder || 0,
        lessons: [],
      };
      queryClient.setQueryData<BaseCourseChapter[]>(
        ['course', courseId, 'chapters'],
        (old) => [...(old || []), optimisticChapter]
      );
      return { previousChapters };
    },
    onSuccess: (data) => {
      queryClient.setQueryData<BaseCourseChapter[]>(
        ['course', courseId, 'chapters'],
        (old) =>
          old?.map((chapter) =>
            chapter.id === `temp-${Date.now()}` ? data : chapter
          )
      );
      toast.success('Chapter created successfully');
      onSuccess?.(data);
    },
    onError: (error, _newData, context) => {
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
      queryClient.invalidateQueries({
        queryKey: ['course', courseId, 'chapters'],
      });
    },
  });

  return { mutate, isPending };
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
    onSuccess: () => {
      toast.success('Chapter reordered successfully');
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
      toast.success('Chapter updated successfully');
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
      toast.success('Chapter deleted successfully');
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
