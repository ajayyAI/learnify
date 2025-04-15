import type {
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
} from '@dnd-kit/core';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { useCallback, useState } from 'react';
import type { Chapter, Lesson } from '../types';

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

interface DraggedItem {
  id: string;
  type: 'chapter' | 'lesson';
  content: Chapter | Lesson;
}

/**
 * Hook to manage drag and drop functionality for curriculum builder
 */
export function useCurriculumDragDrop({
  allChapters,
  handleChapterReorder,
  handleLessonReorder,
}: UseCurriculumDragDropProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draggedItem, setDraggedItem] = useState<DraggedItem | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [isDropAnimating, setIsDropAnimating] = useState(false);

  /**
   * Find a lesson by ID across all chapters
   */
  const findLessonAndChapter = useCallback(
    (lessonId: string): { lesson: Lesson; chapter: Chapter } | null => {
      for (const chapter of allChapters) {
        const lesson = chapter.lessons.find((l) => l.id === lessonId);
        if (lesson) {
          return { lesson, chapter };
        }
      }
      return null;
    },
    [allChapters]
  );

  /**
   * Handle the start of a drag operation
   */
  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const { active } = event;
      const activeId = active.id as string;
      setActiveId(activeId);
      setIsDragging(true);
      setIsDropAnimating(false);

      if (activeId.startsWith('chapter-')) {
        const chapterId = activeId.split('-')[1];
        const chapter = allChapters.find((c) => c.id === chapterId);
        if (chapter) {
          setDraggedItem({
            id: chapterId,
            type: 'chapter',
            content: chapter,
          });
        }
      } else if (activeId.startsWith('lesson-')) {
        const lessonId = activeId.split('-')[1];
        const result = findLessonAndChapter(lessonId);

        if (result) {
          setDraggedItem({
            id: lessonId,
            type: 'lesson',
            content: result.lesson,
          });
        }
      }
    },
    [allChapters, findLessonAndChapter]
  );

  const handleDragOver = useCallback((event: DragOverEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) return;

    setOverId(over.id as string);
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      // Set drop animation state
      setIsDropAnimating(true);

      // Remove any drag-over classes
      document.querySelectorAll('.drag-over').forEach((el) => {
        el.classList.remove('drag-over');
      });

      const { active, over } = event;
      if (!over || active.id === over.id) {
        // If no valid drop target, reset states immediately
        setIsDragging(false);
        setActiveId(null);
        setDraggedItem(null);
        setOverId(null);
        setIsDropAnimating(false);
        return;
      }

      const activeId = active.id as string;
      const overId = over.id as string;

      if (activeId.startsWith('new-') || overId.startsWith('new-')) {
        toast.error('Please save the new item before reordering');
        setIsDragging(false);
        setActiveId(null);
        setDraggedItem(null);
        setOverId(null);
        setIsDropAnimating(false);
        return;
      }

      const [activeType, activeItemId] = activeId.split('-');
      const [, overItemId] = overId.split('-');

      // Process the reordering logic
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

      // Delay resetting the drag state to allow for smooth transition
      setTimeout(() => {
        setIsDragging(false);
        setActiveId(null);
        setDraggedItem(null);
        setOverId(null);
        setIsDropAnimating(false);
      }, 250); // Match this with CSS transition duration
    },
    [allChapters, handleChapterReorder, handleLessonReorder]
  );

  return {
    isDragging,
    activeId,
    draggedItem,
    overId,
    isDropAnimating,
    handleDragStart,
    handleDragOver,
    handleDragEnd,
  };
}
