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
import type { ContentType, CourseChapter, CourseLesson } from '@/types/course';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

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

export const useCreateCourseChapter = ({
  courseId,
  onSuccess,
  onError,
}: {
  courseId: string;
  onSuccess?: (chapter: CourseChapter) => void;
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
      const previousChapters = queryClient.getQueryData<CourseChapter[]>([
        'course',
        courseId,
        'chapters',
      ]);
      const optimisticChapter: CourseChapter = {
        id: `temp-${Date.now()}`,
        courseId,
        title: newData.title,
        description: newData.description || '',
        displayOrder: newData.displayOrder || 0,
        lessons: [],
      };
      queryClient.setQueryData<CourseChapter[]>(
        ['course', courseId, 'chapters'],
        (old) => [...(old || []), optimisticChapter]
      );
      return { previousChapters };
    },
    onSuccess: (data) => {
      queryClient.setQueryData<CourseChapter[]>(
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

export const useUpdateCourseChapter = ({
  chapterId,
  courseId,
  onSuccess,
  onError,
}: {
  chapterId: string;
  courseId: string;
  onSuccess?: (chapter: CourseChapter) => void;
  onError?: (error: string) => void;
}) => {
  const queryClient = useQueryClient();

  const { mutate, isPending } = useMutation({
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
    onMutate: async (updates) => {
      await queryClient.cancelQueries({
        queryKey: ['course', courseId, 'chapters'],
      });
      const previousChapters = queryClient.getQueryData<CourseChapter[]>([
        'course',
        courseId,
        'chapters',
      ]);
      queryClient.setQueryData<CourseChapter[]>(
        ['course', courseId, 'chapters'],
        (old) =>
          old?.map((chapter) =>
            chapter.id === chapterId ? { ...chapter, ...updates } : chapter
          )
      );
      return { previousChapters };
    },
    onSuccess: (data) => {
      queryClient.setQueryData<CourseChapter[]>(
        ['course', courseId, 'chapters'],
        (old) =>
          old?.map((chapter) => (chapter.id === data.id ? data : chapter))
      );
      toast.success('Chapter updated successfully');
      onSuccess?.(data);
    },
    onError: (error, _updates, context) => {
      queryClient.setQueryData(
        ['course', courseId, 'chapters'],
        context?.previousChapters
      );
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to update chapter';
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

export const useDeleteCourseChapter = ({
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
      const previousChapters = queryClient.getQueryData<CourseChapter[]>([
        'course',
        courseId,
        'chapters',
      ]);
      queryClient.setQueryData<CourseChapter[]>(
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

export const useCreateChapterLesson = ({
  chapterId,
  onSuccess,
  onError,
}: {
  chapterId: string;
  onSuccess?: (lesson: CourseLesson) => void;
  onError?: (error: string) => void;
}) => {
  const queryClient = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: async (data: {
      title: string;
      contentType: ContentType;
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
    onMutate: async (newData) => {
      await queryClient.cancelQueries({
        queryKey: ['chapter', chapterId, 'lessons'],
      });
      const previousLessons = queryClient.getQueryData<CourseLesson[]>([
        'chapter',
        chapterId,
        'lessons',
      ]);
      const optimisticLesson: CourseLesson = {
        id: `temp-${Date.now()}`,
        title: newData.title,
        contentType: newData.contentType,
        description: newData.description || '',
        content: newData.content || {},
        durationSeconds: newData.durationSeconds || 0,
        displayOrder: newData.displayOrder || 0,
        isFreePreview: newData.isFreePreview || false,
        chapterId: chapterId,
      };
      queryClient.setQueryData<CourseLesson[]>(
        ['chapter', chapterId, 'lessons'],
        (old) => [...(old || []), optimisticLesson]
      );
      return { previousLessons };
    },
    onSuccess: (data) => {
      queryClient.setQueryData<CourseLesson[]>(
        ['chapter', chapterId, 'lessons'],
        (old) =>
          old?.map((lesson) =>
            lesson.id === `temp-${Date.now()}` ? data : lesson
          )
      );
      toast.success('Lesson created successfully');
      onSuccess?.(data);
    },
    onError: (error, _newData, context) => {
      queryClient.setQueryData(
        ['chapter', chapterId, 'lessons'],
        context?.previousLessons
      );
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to create lesson';
      toast.error(errorMessage);
      onError?.(errorMessage);
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: ['chapter', chapterId, 'lessons'],
      });
    },
  });

  return { mutate, isPending };
};

export const useUpdateLesson = ({
  lessonId,
  chapterId,
  onSuccess,
  onError,
}: {
  lessonId: string;
  chapterId: string;
  onSuccess?: (lesson: CourseLesson) => void;
  onError?: (error: string) => void;
}) => {
  const queryClient = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: async (
      data: Partial<{
        title: string;
        contentType: ContentType;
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
    onMutate: async (updates) => {
      await queryClient.cancelQueries({
        queryKey: ['chapter', chapterId, 'lessons'],
      });
      const previousLessons = queryClient.getQueryData<CourseLesson[]>([
        'chapter',
        chapterId,
        'lessons',
      ]);
      queryClient.setQueryData<CourseLesson[]>(
        ['chapter', chapterId, 'lessons'],
        (old) =>
          old?.map((lesson) =>
            lesson.id === lessonId ? { ...lesson, ...updates } : lesson
          )
      );
      return { previousLessons };
    },
    onSuccess: (data) => {
      queryClient.setQueryData<CourseLesson[]>(
        ['chapter', chapterId, 'lessons'],
        (old) => old?.map((lesson) => (lesson.id === data.id ? data : lesson))
      );
      toast.success('Lesson updated successfully');
      onSuccess?.(data);
    },
    onError: (error, _updates, context) => {
      queryClient.setQueryData(
        ['chapter', chapterId, 'lessons'],
        context?.previousLessons
      );
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to update lesson';
      toast.error(errorMessage);
      onError?.(errorMessage);
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: ['chapter', chapterId, 'lessons'],
      });
    },
  });

  return { mutate, isPending };
};

export const useDeleteLesson = ({
  chapterId,
  onSuccess,
  onError,
}: {
  chapterId: string;
  onSuccess?: () => void;
  onError?: (error: string) => void;
}) => {
  const queryClient = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: async (lessonId: string) => {
      const response = await deleteLesson(lessonId);
      if (!response.success) {
        throw new Error(response.error || 'Failed to delete lesson');
      }
      return lessonId;
    },
    onMutate: async (lessonId) => {
      await queryClient.cancelQueries({
        queryKey: ['chapter', chapterId, 'lessons'],
      });
      const previousLessons = queryClient.getQueryData<CourseLesson[]>([
        'chapter',
        chapterId,
        'lessons',
      ]);
      queryClient.setQueryData<CourseLesson[]>(
        ['chapter', chapterId, 'lessons'],
        (old) => old?.filter((lesson) => lesson.id !== lessonId)
      );
      return { previousLessons };
    },
    onSuccess: () => {
      toast.success('Lesson deleted successfully');
      onSuccess?.();
    },
    onError: (error, _lessonId, context) => {
      queryClient.setQueryData(
        ['chapter', chapterId, 'lessons'],
        context?.previousLessons
      );
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to delete lesson';
      toast.error(errorMessage);
      onError?.(errorMessage);
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: ['chapter', chapterId, 'lessons'],
      });
    },
  });

  return { mutate, isPending };
};
