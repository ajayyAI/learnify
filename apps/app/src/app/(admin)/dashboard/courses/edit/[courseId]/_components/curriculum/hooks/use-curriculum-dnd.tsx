import type {
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
} from '@dnd-kit/core';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { useCallback, useEffect, useRef, useState } from 'react';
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

interface DragOperation {
  activeId: string;
  overId: string;
  timestamp: number;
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

  const lastDragOperationRef = useRef<DragOperation | null>(null);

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

  useEffect(() => {
    const handleTransitionEnd = (e: TransitionEvent) => {
      if (e.propertyName === 'transform' && isDropAnimating) {
        setIsDropAnimating(false);
      }
    };

    document.addEventListener('transitionend', handleTransitionEnd);
    return () => {
      document.removeEventListener('transitionend', handleTransitionEnd);
    };
  }, [isDropAnimating]);

  /**
   * Reset all drag states
   */
  const resetDragStates = useCallback((immediate = false) => {
    if (immediate) {
      setIsDragging(false);
      setActiveId(null);
      setDraggedItem(null);
      setOverId(null);
      setIsDropAnimating(false);
    } else {
      const timeoutId = setTimeout(() => {
        requestAnimationFrame(() => {
          setIsDragging(false);
          requestAnimationFrame(() => {
            setActiveId(null);
            setDraggedItem(null);
            setOverId(null);
          });
        });
      }, 250);

      return () => clearTimeout(timeoutId);
    }
  }, []);

  /**
   * Check if this is a duplicate or too rapid drag operation
   */
  const isDuplicateOperation = useCallback(
    (activeId: string, overId: string): boolean => {
      const now = Date.now();
      if (
        lastDragOperationRef.current &&
        lastDragOperationRef.current.activeId === activeId &&
        lastDragOperationRef.current.overId === overId &&
        now - lastDragOperationRef.current.timestamp < 500
      ) {
        return true;
      }

      // Record this operation
      lastDragOperationRef.current = {
        activeId,
        overId,
        timestamp: now,
      };

      return false;
    },
    []
  );

  /**
   * Process chapter or lesson reordering
   */
  const processReordering = useCallback(
    (
      activeId: string,
      overId: string,
      activeType: string,
      overType: string
    ) => {
      const activeItemId = activeId.split('-')[1];
      const overItemId = overId.split('-')[1];

      if (activeType === 'chapter') {
        handleChapterReorder(activeItemId, overItemId);
      } else if (activeType === 'lesson') {
        const sourceChapter = allChapters.find((c) =>
          c.lessons.some((l) => l.id === activeItemId)
        );

        let targetChapter: Chapter | undefined;
        if (overType === 'chapter') {
          targetChapter = allChapters.find((c) => c.id === overItemId);
        } else {
          targetChapter = allChapters.find((c) =>
            c.lessons.some((l) => l.id === overItemId)
          );
        }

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
        resetDragStates(true);
        return;
      }

      const activeId = active.id as string;
      const overId = over.id as string;

      // Prevent duplicate operations or rapid successive operations
      if (isDuplicateOperation(activeId, overId)) {
        resetDragStates(true);
        return;
      }

      if (activeId.startsWith('new-') || overId.startsWith('new-')) {
        toast.error('Please save the new item before reordering');
        resetDragStates(true);
        return;
      }

      const [activeType] = activeId.split('-');
      const [overType] = overId.split('-');

      // Process the reordering logic
      processReordering(activeId, overId, activeType, overType);

      // Delay resetting states for smooth animation
      resetDragStates();
    },
    [resetDragStates, isDuplicateOperation, processReordering]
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
