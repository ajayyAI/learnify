import {
  useCreateLesson,
  useDeleteLesson,
  useReorderLesson,
  useUpdateLesson,
  useUpdateLessonStatus,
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
  const updateLessonStatusMutation = useUpdateLessonStatus(courseId);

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
      const lesson = lessonId.startsWith('new-')
        ? pendingLessons[chapterId]?.find((l) => l.id === lessonId)
        : allChapters
            .find((c) => c.id === chapterId)
            ?.lessons.find((l) => l.id === lessonId);

      if (!lesson) return;

      if (lessonId.startsWith('new-')) {
        const { title, contentType, content, state, isExpanded } = updates;

        if (title?.trim()) {
          const finalContentType = contentType || lesson.contentType;

          const chapter = allChapters.find((c) => c.id === chapterId);
          if (chapter?.lessons) {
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

              createLessonMutation.mutate({
                chapterId,
                title: title.trim(),
                contentType: finalContentType,
                displayOrder: newDisplayOrder,
                content,
              });

              if (existingLessonsToUpdate.length > 0) {
                existingLessonsToUpdate.forEach((lessonToUpdate) => {
                  updateLessonMutation.mutate({
                    chapterId,
                    lessonId: lessonToUpdate.id,
                    updates: { displayOrder: lessonToUpdate.displayOrder },
                  });
                });
              }
            }
          }

          setPendingLessons((prev) => ({
            ...prev,
            [chapterId]:
              prev[chapterId]?.filter((l) => l.id !== lessonId) || [],
          }));
        } else {
          setPendingLessons((prev) => {
            const lessons = prev[chapterId] || [];
            return {
              ...prev,
              [chapterId]: lessons.map((l) => {
                if (l.id === lessonId) {
                  return { ...l, ...updates };
                }
                return l;
              }),
            };
          });

          if (state) setLessonState(lessonId, state);
          if (isExpanded !== undefined) toggleLessonExpand(lessonId);
        }
      } else {
        const { state, isExpanded, ...dataUpdates } = updates;

        if (state) setLessonState(lessonId, state);
        if (isExpanded !== undefined) toggleLessonExpand(lessonId);

        if (Object.keys(dataUpdates).length > 0) {
          updateLessonMutation.mutate({
            chapterId,
            lessonId,
            updates: dataUpdates,
          });
        }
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
    (chapterId: string, lessonId: string, updates?: Partial<Lesson>) => {
      if (lessonId.startsWith('new-')) {
        setPendingLessons((prev) => ({
          ...prev,
          [chapterId]: prev[chapterId]?.filter((l) => l.id !== lessonId) || [],
        }));
        setLessonState(lessonId, 'view');
      } else {
        if (updates) {
          handleUpdateLesson(chapterId, lessonId, updates);
          return;
        }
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

  /**
   * Handle content type selection or transition to content editing
   * @param chapterId - Chapter ID
   * @param lessonId - Lesson ID
   * @param contentType - Optional content type to set
   */
  const handleSelectContent = useCallback(
    (chapterId: string, lessonId: string, contentType?: ContentType) => {
      if (contentType) {
        if (contentType === ContentType.DOCUMENT) {
          handleUpdateLesson(chapterId, lessonId, {
            contentType,
            state: 'document-edit',
          });
        } else {
          handleUpdateLesson(chapterId, lessonId, {
            contentType,
            state: 'view',
          });
        }
      } else {
        handleUpdateLesson(chapterId, lessonId, { state: 'content-select' });
      }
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

  const handleUpdateStatus = useCallback(
    (chapterId: string, lessonId: string, status: string) => {
      if (lessonId.startsWith('new-')) {
        toast.error('Cannot update status of unsaved lessons');
        return;
      }

      updateLessonStatusMutation.mutate({
        chapterId,
        lessonId,
        status,
      });
    },
    [updateLessonStatusMutation]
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
    handleUpdateStatus,
  };
}
