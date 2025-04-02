import {
  useCreateChapter,
  useDeleteChapter,
  useReorderChapter,
  useUpdateChapter,
} from '@/hooks/course-chapters';
import { useCallback } from 'react';
import type * as React from 'react';
import type { Chapter } from '../types';

interface UseChapterActionsProps {
  courseId: string;
  allChapters: Chapter[];
  pendingChapters: Chapter[];
  setPendingChapters: React.Dispatch<React.SetStateAction<Chapter[]>>;
  editingChapterId: string | null;
  setEditingChapterId: (id: string | null) => void;
}

export function useChapterActions({
  courseId,
  allChapters,
  pendingChapters,
  setPendingChapters,
  setEditingChapterId,
}: UseChapterActionsProps) {
  const createChapterMutation = useCreateChapter({ courseId });
  const updateChapterMutation = useUpdateChapter({ courseId });
  const deleteChapterMutation = useDeleteChapter({ courseId });
  const reorderChapterMutation = useReorderChapter({ courseId });

  const handleAddChapter = useCallback(
    (afterChapterId?: string) => {
      const tempId = `new-chapter-${Date.now()}`;
      let displayOrder: number;

      if (afterChapterId) {
        const afterChapter = allChapters.find((c) => c.id === afterChapterId);
        if (afterChapter) {
          const sortedChapters = [...allChapters].sort(
            (a, b) => a.displayOrder - b.displayOrder
          );
          const afterIndex = sortedChapters.findIndex(
            (c) => c.id === afterChapterId
          );
          const nextChapter = sortedChapters[afterIndex + 1];
          if (nextChapter) {
            displayOrder =
              (afterChapter.displayOrder + nextChapter.displayOrder) / 2;
          } else {
            displayOrder = afterChapter.displayOrder + 1;
          }
        } else {
          displayOrder = 0;
        }
      } else {
        const maxOrder = Math.max(
          ...(allChapters.map((c) => c.displayOrder) || [0])
        );
        displayOrder = maxOrder + 1;
      }

      const newChapter: Chapter = {
        id: tempId,
        courseId,
        title: '',
        description: '',
        displayOrder,
        lessons: [],
        isEditing: true,
      };

      setPendingChapters((prev) => [...prev, newChapter]);
      setEditingChapterId(tempId);
    },
    [allChapters, courseId, setEditingChapterId, setPendingChapters]
  );

  const handleUpdateChapter = useCallback(
    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
    (id: string, updates: Partial<Chapter>) => {
      if (id.startsWith('new-')) {
        const { title, description } = updates;
        if (!title) return;

        const chapter = pendingChapters.find((c) => c.id === id);
        if (chapter) {
          const sortedChapters = [...allChapters].sort(
            (a, b) => a.displayOrder - b.displayOrder
          );
          const newDisplayOrder = sortedChapters.findIndex((c) => c.id === id);

          if (newDisplayOrder >= 0) {
            const chaptersToUpdate = sortedChapters.map((c, index) => ({
              id: c.id,
              displayOrder: index,
              isNew: c.id.startsWith('new-'),
            }));

            const existingChaptersToUpdate = chaptersToUpdate.filter(
              (c) =>
                !c.isNew &&
                c.displayOrder !==
                  allChapters.find((ch) => ch.id === c.id)?.displayOrder
            );

            createChapterMutation.mutate(
              { title, description, displayOrder: newDisplayOrder },
              {
                onSuccess: () => {
                  setPendingChapters((prev) => prev.filter((c) => c.id !== id));
                  setEditingChapterId(null);
                  existingChaptersToUpdate.forEach((c) => {
                    updateChapterMutation.mutate({
                      chapterId: c.id,
                      updates: { displayOrder: c.displayOrder },
                    });
                  });
                },
                onError: () =>
                  setPendingChapters((prev) => prev.filter((c) => c.id !== id)),
              }
            );
          }
        }
      } else {
        const { isEditing, ...dataUpdates } = updates;
        if (isEditing !== undefined) setEditingChapterId(isEditing ? id : null);
        if (Object.keys(dataUpdates).length > 0)
          updateChapterMutation.mutate({ chapterId: id, updates: dataUpdates });
      }
    },
    [
      createChapterMutation,
      updateChapterMutation,
      setEditingChapterId,
      setPendingChapters,
      pendingChapters,
      allChapters,
    ]
  );

  const handleCancelChapter = useCallback(
    (id: string) => {
      if (id.startsWith('new-'))
        setPendingChapters((prev) => prev.filter((c) => c.id !== id));
      setEditingChapterId(null);
    },
    [setEditingChapterId, setPendingChapters]
  );

  const handleDeleteChapter = useCallback(
    (id: string) => deleteChapterMutation.mutate(id),
    [deleteChapterMutation]
  );

  const handleChapterReorder = useCallback(
    (activeId: string, overId: string) => {
      const oldIndex = allChapters.findIndex((c) => c.id === activeId);
      const newIndex = allChapters.findIndex((c) => c.id === overId);
      if (oldIndex !== newIndex)
        reorderChapterMutation.mutate({
          chapterId: activeId,
          newDisplayOrder: newIndex,
        });
    },
    [allChapters, reorderChapterMutation]
  );

  return {
    handleAddChapter,
    handleUpdateChapter,
    handleCancelChapter,
    handleDeleteChapter,
    handleChapterReorder,
  };
}
