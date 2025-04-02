import {
  useCreateLesson,
  useDeleteLesson,
  useReorderLesson,
  useUpdateLesson,
} from '@/hooks/course-lessons';
import { ContentType } from '@/types';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { useCallback } from 'react';
import type * as React from 'react';
import type { Chapter, Lesson } from '../types';

interface UseLessonActionsProps {
  courseId: string;
  allChapters: Chapter[];
  pendingLessons: Record<string, Lesson[]>;
  setPendingLessons: React.Dispatch<
    React.SetStateAction<Record<string, Lesson[]>>
  >;
  setLessonState: (id: string, state: Lesson['state']) => void;
  toggleLessonExpand: (id: string) => void;
}

export function useLessonActions({
  courseId,
  allChapters,
  pendingLessons,
  setPendingLessons,
  setLessonState,
  toggleLessonExpand,
}: UseLessonActionsProps) {
  const createLessonMutation = useCreateLesson(courseId);
  const updateLessonMutation = useUpdateLesson(courseId);
  const deleteLessonMutation = useDeleteLesson(courseId);
  const reorderLessonMutation = useReorderLesson(courseId);

  const handleAddLesson = useCallback(
    (chapterId: string, afterLessonId?: string) => {
      const tempId = `new-lesson-${Date.now()}`;
      const chapter = allChapters.find((c) => c.id === chapterId);
      let displayOrder: number;

      if (afterLessonId) {
        const afterLesson = chapter?.lessons?.find(
          (l) => l.id === afterLessonId
        );
        if (afterLesson) {
          const sortedLessons = [...(chapter?.lessons || [])].sort(
            (a, b) => a.displayOrder - b.displayOrder
          );
          const afterIndex = sortedLessons.findIndex(
            (l) => l.id === afterLessonId
          );
          const nextLesson = sortedLessons[afterIndex + 1];
          if (nextLesson) {
            displayOrder =
              (afterLesson.displayOrder + nextLesson.displayOrder) / 2;
          } else {
            displayOrder = afterLesson.displayOrder + 1;
          }
        } else {
          displayOrder = 0;
        }
      } else {
        const maxOrder = Math.max(
          ...(chapter?.lessons.map((l) => l.displayOrder) || [0])
        );
        displayOrder = maxOrder + 1;
      }

      const newLesson: Lesson = {
        id: tempId,
        chapterId,
        title: '',
        description: '',
        contentType: ContentType.VIDEO,
        displayOrder,
        isFreePreview: false,
        state: 'edit',
        isExpanded: false,
        resources: [],
      };

      setPendingLessons((prev) => ({
        ...prev,
        [chapterId]: [...(prev[chapterId] || []), newLesson],
      }));
      setLessonState(tempId, 'edit');
    },
    [allChapters, setLessonState, setPendingLessons]
  );

  const handleUpdateLesson = useCallback(
    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
    (chapterId: string, lessonId: string, updates: Partial<Lesson>) => {
      if (lessonId.startsWith('new-')) {
        const { title, isFreePreview } = updates;
        if (!title) return;

        const lesson = Object.values(pendingLessons)
          .flat()
          .find((l) => l.id === lessonId);
        const contentType = lesson?.contentType || ContentType.VIDEO;
        const chapter = allChapters.find((c) => c.id === chapterId);

        if (chapter) {
          const sortedLessons = [...chapter.lessons].sort(
            (a, b) => a.displayOrder - b.displayOrder
          );
          const newDisplayOrder = sortedLessons.findIndex(
            (l) => l.id === lessonId
          );

          if (newDisplayOrder >= 0) {
            const lessonsToUpdate = sortedLessons.map((l, index) => ({
              id: l.id,
              displayOrder: index,
              isNew: l.id.startsWith('new-'),
            }));

            const existingLessonsToUpdate = lessonsToUpdate.filter(
              (l) =>
                !l.isNew &&
                l.displayOrder !==
                  chapter.lessons.find((lesson) => lesson.id === l.id)
                    ?.displayOrder
            );

            createLessonMutation.mutate(
              {
                chapterId,
                title,
                contentType,
                displayOrder: newDisplayOrder,
                isFreePreview,
              },
              {
                onSuccess: () => {
                  setPendingLessons((prev) => ({
                    ...prev,
                    [chapterId]:
                      prev[chapterId]?.filter((l) => l.id !== lessonId) || [],
                  }));
                  setLessonState(lessonId, 'view');
                  existingLessonsToUpdate.forEach((l) => {
                    updateLessonMutation.mutate({
                      chapterId,
                      lessonId: l.id,
                      updates: { displayOrder: l.displayOrder },
                    });
                  });
                },
                onError: () =>
                  setPendingLessons((prev) => ({
                    ...prev,
                    [chapterId]:
                      prev[chapterId]?.filter((l) => l.id !== lessonId) || [],
                  })),
              }
            );
          }
        }
      } else {
        const { state, isExpanded, resources, ...dataUpdates } = updates;
        if (state) setLessonState(lessonId, state);
        if (isExpanded !== undefined) toggleLessonExpand(lessonId);
        if (Object.keys(dataUpdates).length > 0)
          updateLessonMutation.mutate({
            chapterId,
            lessonId,
            updates: dataUpdates,
          });
      }
    },
    [
      createLessonMutation,
      updateLessonMutation,
      pendingLessons,
      setLessonState,
      toggleLessonExpand,
      allChapters,
      setPendingLessons,
    ]
  );

  const handleDeleteLesson = useCallback(
    (chapterId: string, lessonId: string) =>
      deleteLessonMutation.mutate({ chapterId, lessonId }),
    [deleteLessonMutation]
  );

  const handleToggleLesson = useCallback(
    (chapterId: string, lessonId: string) => {
      if (lessonId.startsWith('new-')) {
        setPendingLessons((prev) => ({
          ...prev,
          [chapterId]: prev[chapterId]?.filter((l) => l.id !== lessonId) || [],
        }));
        setLessonState(lessonId, 'view');
      } else {
        const lesson = allChapters
          .find((c) => c.id === chapterId)
          ?.lessons?.find((l) => l.id === lessonId);
        handleUpdateLesson(chapterId, lessonId, {
          state: lesson?.state === 'view' ? 'edit' : 'view',
        });
      }
    },
    [allChapters, handleUpdateLesson, setLessonState, setPendingLessons]
  );

  const handleLessonReorder = useCallback(
    (
      activeId: string,
      overId: string,
      sourceChapter: Chapter,
      targetChapter: Chapter
    ) => {
      if (sourceChapter.id === targetChapter.id) {
        const newDisplayOrder = targetChapter.lessons.findIndex(
          (l) => l.id === overId
        );
        if (
          newDisplayOrder >= 0 &&
          newDisplayOrder !==
            sourceChapter.lessons.findIndex((l) => l.id === activeId)
        ) {
          reorderLessonMutation.mutate({
            chapterId: sourceChapter.id,
            lessonId: activeId,
            newDisplayOrder,
          });
        }
      } else {
        toast.info('Lessons cannot be moved between chapters.');
      }
    },
    [reorderLessonMutation]
  );

  const handleToggleLessonExpand = useCallback(
    (chapterId: string, lessonId: string) => {
      const lesson = allChapters
        .find((c) => c.id === chapterId)
        ?.lessons.find((l) => l.id === lessonId);
      handleUpdateLesson(chapterId, lessonId, {
        isExpanded: !lesson?.isExpanded,
      });
    },
    [allChapters, handleUpdateLesson]
  );

  const handleSelectContent = useCallback(
    (chapterId: string, lessonId: string, contentType?: ContentType) => {
      handleUpdateLesson(chapterId, lessonId, {
        state: contentType ? 'view' : 'content-select',
        ...(contentType && { contentType }),
      });
    },
    [handleUpdateLesson]
  );

  const handleLessonDescription = useCallback(
    (chapterId: string, lessonId: string) => {
      handleUpdateLesson(chapterId, lessonId, { state: 'description' });
    },
    [handleUpdateLesson]
  );

  const handleLessonResources = useCallback(
    (chapterId: string, lessonId: string) => {
      handleUpdateLesson(chapterId, lessonId, { state: 'resources' });
    },
    [handleUpdateLesson]
  );

  const handleLessonDescriptionSave = useCallback(
    (chapterId: string, lessonId: string, description: string) => {
      handleUpdateLesson(chapterId, lessonId, { description, state: 'view' });
    },
    [handleUpdateLesson]
  );

  const handleLessonResourcesSave = useCallback(
    (chapterId: string, lessonId: string, resources: Lesson['resources']) => {
      handleUpdateLesson(chapterId, lessonId, {
        content: { resources },
        state: 'view',
      });
    },
    [handleUpdateLesson]
  );

  return {
    handleAddLesson,
    handleUpdateLesson,
    handleDeleteLesson,
    handleToggleLesson,
    handleLessonReorder,
    handleToggleLessonExpand,
    handleSelectContent,
    handleLessonDescription,
    handleLessonResources,
    handleLessonDescriptionSave,
    handleLessonResourcesSave,
  };
}
