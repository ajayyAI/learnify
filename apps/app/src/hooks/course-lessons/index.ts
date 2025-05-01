import {
  createChapterLesson,
  deleteLesson,
  getChapterLessons,
  getLesson,
  reorderLesson,
  updateLesson,
  updateLessonStatus,
} from '@/services';
import type { BaseCourseChapter, BaseCourseLesson, ContentType } from '@/types';
import { toast } from '@learnify/design-system/components/ui/sonner';
import type { AssetSummary, Resource } from '@learnify/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

type DetailedLessonData = BaseCourseLesson & {
  resources?: Readonly<Resource>[];
  mediaAsset?: Readonly<AssetSummary>;
};

export const useLesson = (
  lessonId: string | undefined,
  options?: {
    includeResources?: boolean;
    includeMedia?: boolean;
  },
  queryOptions?: { enabled?: boolean }
) => {
  return useQuery({
    queryKey: ['lesson', lessonId, options],
    queryFn: async (): Promise<DetailedLessonData> => {
      if (!lessonId) {
        throw new Error('Lesson ID is required to fetch lesson details.');
      }
      const response = await getLesson(lessonId, options);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to fetch lesson details');
      }
      return response.data as DetailedLessonData;
    },
    enabled: !!lessonId && (queryOptions?.enabled ?? true),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
};

export const useLessons = (chapterId: string) => {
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

export const useCreateLesson = (courseId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      chapterId: string;
      title: string;
      contentType: ContentType;
      description?: string;
      content?: Record<string, unknown>;
      durationSeconds?: number;
      displayOrder: number;
      isFreePreview?: boolean;
    }) => {
      const { chapterId, ...lessonData } = data;
      const response = await createChapterLesson(chapterId, lessonData);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to create lesson');
      }
      return response.data;
    },
    onMutate: async (newLessonData) => {
      // Cancel any outgoing queries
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

      // Create the new lesson with a temporary ID
      const tempId = `temp-lesson-${Date.now()}`;
      const newLesson: BaseCourseLesson = {
        id: tempId,
        chapterId: newLessonData.chapterId,
        title: newLessonData.title,
        contentType: newLessonData.contentType,
        description: newLessonData.description || '',
        content: newLessonData.content || {},
        durationSeconds: newLessonData.durationSeconds || 0,
        displayOrder: newLessonData.displayOrder,
        isFreePreview: newLessonData.isFreePreview || false,
      };

      // Update the target chapter with the new lesson and shift subsequent lessons
      const updatedChapters = previousChapters.map((chapter) => {
        if (chapter.id === newLessonData.chapterId) {
          const sortedLessons = [...(chapter.lessons || [])].sort(
            (a, b) => a.displayOrder - b.displayOrder
          );
          const updatedLessons = sortedLessons.reduce(
            (acc: BaseCourseLesson[], lesson) => {
              if (lesson.displayOrder < newLessonData.displayOrder) {
                acc.push(lesson);
              } else {
                acc.push({ ...lesson, displayOrder: lesson.displayOrder + 1 });
              }
              return acc;
            },
            []
          );
          updatedLessons.splice(newLessonData.displayOrder, 0, newLesson);

          // Renormalize lesson display orders
          const finalLessons = updatedLessons.map((lesson, index) => ({
            ...lesson,
            displayOrder: index,
          }));

          return { ...chapter, lessons: finalLessons };
        }
        return chapter;
      });

      // Update the cache optimistically
      queryClient.setQueryData(
        ['course', courseId, 'chapters'],
        updatedChapters
      );

      // Return context for rollback
      return { previousChapters, tempId, chapterId: newLessonData.chapterId };
    },
    onSuccess: (data, _variables, context) => {
      // Replace the temporary lesson with the server response
      queryClient.setQueryData<BaseCourseChapter[]>(
        ['course', courseId, 'chapters'],
        (old) =>
          old?.map((chapter) =>
            chapter.id === context.chapterId
              ? {
                  ...chapter,
                  lessons: chapter.lessons?.map((lesson) =>
                    lesson.id === context.tempId ? data : lesson
                  ),
                }
              : chapter
          )
      );
    },
    onError: (error, _variables, context) => {
      // Rollback to previous state on error
      queryClient.setQueryData(
        ['course', courseId, 'chapters'],
        context?.previousChapters
      );
      toast.error(error.message || 'Failed to create lesson');
    },
    onSettled: () => {
      // Invalidate to sync with server
      queryClient.invalidateQueries({
        queryKey: ['course', courseId, 'chapters'],
      });
    },
  });
};

export const useReorderLesson = (courseId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      chapterId,
      lessonId,
      newDisplayOrder,
    }: { chapterId: string; lessonId: string; newDisplayOrder: number }) => {
      const response = await reorderLesson(
        lessonId,
        chapterId,
        newDisplayOrder
      );
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to reorder lesson');
      }
      return response.data;
    },
    onMutate: async ({ chapterId, lessonId, newDisplayOrder }) => {
      // Cancel any outgoing queries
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

      if (previousChapters.length > 0) {
        const chapterIndex = previousChapters.findIndex(
          (c) => c.id === chapterId
        );
        if (chapterIndex === -1) return { previousChapters };

        const chapter = previousChapters[chapterIndex];
        const lessons = chapter.lessons || [];
        const currentIndex = lessons.findIndex((l) => l.id === lessonId);
        if (currentIndex === -1) return { previousChapters };

        // Reorder the lessons within the chapter
        const newLessons = [...(lessons || [])];
        const [movedLesson] = newLessons.splice(currentIndex, 1);
        newLessons.splice(newDisplayOrder, 0, movedLesson);

        // Update displayOrder for all lessons
        const updatedLessons = newLessons.map((lesson, index) => ({
          ...lesson,
          displayOrder: index,
        }));

        // Update the chapters array with the reordered lessons
        const updatedChapters = [...previousChapters];
        updatedChapters[chapterIndex] = { ...chapter, lessons: updatedLessons };

        queryClient.setQueryData(
          ['course', courseId, 'chapters'],
          updatedChapters
        );
      }

      return { previousChapters };
    },
    onError: (error, _variables, context) => {
      // Rollback on error
      if (context?.previousChapters) {
        queryClient.setQueryData(
          ['course', courseId, 'chapters'],
          context.previousChapters
        );
      }
      toast.error(error.message || 'Failed to reorder lesson');
    },
    onSettled: () => {
      // Invalidate to sync with server
      queryClient.invalidateQueries({
        queryKey: ['course', courseId, 'chapters'],
      });
    },
  });
};

export const useUpdateLesson = (courseId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      chapterId: string;
      lessonId: string;
      updates: Partial<BaseCourseLesson>;
    }) => {
      const { lessonId, updates } = data;
      const response = await updateLesson(lessonId, updates);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to update lesson');
      }
      return response.data;
    },
    onMutate: async (newData) => {
      // Cancel any outgoing queries to avoid overwriting our optimistic update
      await queryClient.cancelQueries({
        queryKey: ['course', courseId, 'chapters'],
      });

      // Snapshot the previous chapters data
      const previousChapters = queryClient.getQueryData<BaseCourseChapter[]>([
        'course',
        courseId,
        'chapters',
      ]);

      if (previousChapters) {
        // Optimistically update the chapters data
        const updatedChapters = previousChapters.map((chapter) => {
          if (chapter.id === newData.chapterId) {
            const updatedLessons = chapter.lessons?.map((lesson) =>
              lesson.id === newData.lessonId
                ? { ...lesson, ...newData.updates }
                : lesson
            );
            return { ...chapter, lessons: updatedLessons };
          }
          return chapter;
        });
        queryClient.setQueryData<BaseCourseChapter[]>(
          ['course', courseId, 'chapters'],
          updatedChapters
        );
      }

      // Return context for rollback on error
      return {
        previousChapters,
        chapterId: newData.chapterId,
        lessonId: newData.lessonId,
      };
    },
    onSuccess: (data, _variables, context) => {
      // Replace the optimistically updated lesson with the actual server data
      queryClient.setQueryData<BaseCourseChapter[]>(
        ['course', courseId, 'chapters'],
        (old) =>
          old?.map((chapter) =>
            chapter.id === context.chapterId
              ? {
                  ...chapter,
                  lessons: chapter.lessons?.map((lesson) =>
                    lesson.id === context.lessonId ? data : lesson
                  ),
                }
              : chapter
          )
      );
      // Invalidate the query to fetch the latest data
      queryClient.invalidateQueries({
        queryKey: ['course', courseId, 'chapters'],
      });
    },
    onError: (error, _newData, context) => {
      // Revert to the previous chapters data on error
      queryClient.setQueryData(
        ['course', courseId, 'chapters'],
        context?.previousChapters
      );
      toast.error(error.message || 'Failed to update lesson');
    },
    onSettled: () => {
      // Ensure the query is invalidated after settling (success or error)
      queryClient.invalidateQueries({
        queryKey: ['course', courseId, 'chapters'],
      });
    },
  });
};

export const useUpdateLessonStatus = (courseId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      chapterId: string;
      lessonId: string;
      status: string;
    }) => {
      const { lessonId, status } = data;
      const response = await updateLessonStatus(lessonId, status);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to update lesson status');
      }
      return response.data;
    },
    onMutate: async (data) => {
      // Cancel any outgoing queries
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

      // Optimistically update the lesson status
      const updatedChapters = previousChapters.map((chapter) => {
        if (chapter.id === data.chapterId) {
          const updatedLessons = chapter.lessons?.map((lesson) =>
            lesson.id === data.lessonId
              ? { ...lesson, status: data.status }
              : lesson
          );
          return { ...chapter, lessons: updatedLessons };
        }
        return chapter;
      });

      // Update the cache optimistically
      queryClient.setQueryData(
        ['course', courseId, 'chapters'],
        updatedChapters
      );

      // Return context for rollback
      return {
        previousChapters,
        chapterId: data.chapterId,
        lessonId: data.lessonId,
      };
    },
    onSuccess: (data, _variables, context) => {
      // Replace the optimistically updated lesson with the actual server data
      queryClient.setQueryData<BaseCourseChapter[]>(
        ['course', courseId, 'chapters'],
        (old) =>
          old?.map((chapter) =>
            chapter.id === context.chapterId
              ? {
                  ...chapter,
                  lessons: chapter.lessons?.map((lesson) =>
                    lesson.id === context.lessonId ? data : lesson
                  ),
                }
              : chapter
          )
      );

      // Invalidate the query to fetch the latest data
      queryClient.invalidateQueries({
        queryKey: ['course', courseId, 'chapters'],
      });
    },
    onError: (error, _variables, context) => {
      // Rollback to previous state on error
      queryClient.setQueryData(
        ['course', courseId, 'chapters'],
        context?.previousChapters
      );
      toast.error(error.message || 'Failed to update lesson status');
    },
    onSettled: () => {
      // Invalidate to sync with server
      queryClient.invalidateQueries({
        queryKey: ['course', courseId, 'chapters'],
      });
    },
  });
};

export const useDeleteLesson = (courseId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { chapterId: string; lessonId: string }) => {
      const { lessonId } = data;
      const response = await deleteLesson(lessonId);
      if (!response.success) {
        throw new Error(response.error || 'Failed to delete lesson');
      }
      return lessonId;
    },
    onMutate: async (data) => {
      // Cancel any outgoing queries to avoid overwriting our optimistic update
      await queryClient.cancelQueries({
        queryKey: ['course', courseId, 'chapters'],
      });

      // Snapshot the previous chapters data
      const previousChapters = queryClient.getQueryData<BaseCourseChapter[]>([
        'course',
        courseId,
        'chapters',
      ]);

      if (previousChapters) {
        // Optimistically remove the lesson from the chapter
        const updatedChapters = previousChapters.map((chapter) => {
          if (chapter.id === data.chapterId) {
            const updatedLessons = chapter.lessons?.filter(
              (lesson) => lesson.id !== data.lessonId
            );
            return { ...chapter, lessons: updatedLessons };
          }
          return chapter;
        });
        queryClient.setQueryData<BaseCourseChapter[]>(
          ['course', courseId, 'chapters'],
          updatedChapters
        );
      }

      // Return context for rollback on error
      return { previousChapters, chapterId: data.chapterId };
    },
    onSuccess: () => {
      // Invalidate the query to fetch the latest data
      queryClient.invalidateQueries({
        queryKey: ['course', courseId, 'chapters'],
      });
    },
    onError: (error, _data, context) => {
      // Revert to the previous chapters data on error
      queryClient.setQueryData(
        ['course', courseId, 'chapters'],
        context?.previousChapters
      );
      toast.error(error.message || 'Failed to delete lesson');
    },
    onSettled: () => {
      // Ensure the query is invalidated after settling (success or error)
      queryClient.invalidateQueries({
        queryKey: ['course', courseId, 'chapters'],
      });
    },
  });
};
