import type { DragEndEvent } from '@dnd-kit/core';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { useCallback, useState } from 'react';
import type { Chapter } from '../types';

interface UseCurriculumDragDropProps {
  allChapters: Chapter[];
  handleChapterReorder: (activeId: string, overId: string) => void;
  handleLessonReorder: (
    activeId: string,
    overId: string,
    sourceChapter: Chapter,
    targetChapter: Chapter
  ) => void;
}

export function useCurriculumDragDrop({
  allChapters,
  handleChapterReorder,
  handleLessonReorder,
}: UseCurriculumDragDropProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragStart = useCallback(() => setIsDragging(true), []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      setIsDragging(false);
      const { active, over } = event;
      if (!over || active.id === over.id) return;

      const activeId = active.id as string;
      const overId = over.id as string;

      if (activeId.startsWith('new-') || overId.startsWith('new-')) {
        toast.error('Please save the new item before reordering');
        return;
      }

      const [activeType, activeItemId] = activeId.split('-');
      const [_overType, overItemId] = overId.split('-');

      if (activeType === 'chapter') {
        handleChapterReorder(activeItemId, overItemId);
      } else if (activeType === 'lesson') {
        const sourceChapter = allChapters.find((c) =>
          c.lessons.some((l) => l.id === activeItemId)
        );
        const targetChapter =
          allChapters.find((c) => c.lessons.some((l) => l.id === overItemId)) ||
          allChapters.find((c) => c.id === overItemId);

        if (sourceChapter && targetChapter) {
          handleLessonReorder(
            activeItemId,
            overItemId,
            sourceChapter,
            targetChapter
          );
        }
      }
    },
    [allChapters, handleChapterReorder, handleLessonReorder]
  );

  return {
    isDragging,
    handleDragStart,
    handleDragEnd,
  };
}
