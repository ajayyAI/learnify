'use client';

import { useChapters } from '@/hooks/course-chapters';
import type { BaseCourseChapter, BaseCourseLesson } from '@/types/course';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  type Modifier,
  PointerSensor,
  closestCenter,
  defaultDropAnimationSideEffects,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { Button } from '@learnify/design-system/components/ui/button';
import { Plus } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';

import { ChapterList } from './chapter-item/chapter-list';
import { useChapterActions } from './hooks/use-chapter-actions';
import { useCurriculumDragDrop } from './hooks/use-curriculum-dnd';
import { useCurriculumUIState } from './hooks/use-curriculum-state';
import { useLessonActions } from './hooks/use-lesson-actions';
import type { Chapter, Lesson } from './types';

export function CurriculumBuilder() {
  const { courseId } = useParams<{ courseId: string }>();
  const {
    data: courseChapters,
    isLoading,
    error,
  } = useChapters({ courseId, includeLessons: true });

  const {
    editingChapterId,
    setEditingChapterId,
    lessonStates,
    setLessonState,
    expandedLessonIds,
    toggleLessonExpand,
  } = useCurriculumUIState();

  const [pendingChapters, setPendingChapters] = useState<Chapter[]>([]);
  const [pendingLessons, setPendingLessons] = useState<
    Record<string, Lesson[]>
  >({});

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const allChapters = useMemo(() => {
    const fetchedChapters = (courseChapters || []).map(
      (courseChapter: BaseCourseChapter) => {
        const fetchedLessons: Lesson[] = (courseChapter.lessons || []).map(
          (courseLesson: BaseCourseLesson) => ({
            ...courseLesson,
            state: lessonStates[courseLesson.id] || 'view',
            isExpanded: expandedLessonIds.has(courseLesson.id),
            resources: [],
          })
        );
        const tempLessons = pendingLessons[courseChapter.id] || [];
        return {
          ...courseChapter,
          lessons: [...fetchedLessons, ...tempLessons].sort(
            (a, b) => a.displayOrder - b.displayOrder
          ),
          isEditing: editingChapterId === courseChapter.id,
        };
      }
    );
    return [...fetchedChapters, ...pendingChapters].sort(
      (a, b) => a.displayOrder - b.displayOrder
    );
  }, [
    courseChapters,
    pendingChapters,
    pendingLessons,
    lessonStates,
    expandedLessonIds,
    editingChapterId,
  ]);

  // Use the hooks
  const {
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
  } = useLessonActions({
    courseId,
    allChapters,
    pendingLessons,
    setPendingLessons,
    setLessonState,
    toggleLessonExpand,
  });

  const {
    handleAddChapter,
    handleUpdateChapter,
    handleCancelChapter,
    handleDeleteChapter,
    handleChapterReorder,
  } = useChapterActions({
    courseId,
    allChapters,
    pendingChapters,
    setPendingChapters,
    editingChapterId,
    setEditingChapterId,
  });

  const {
    isDragging,
    draggedItem,
    isDropAnimating,
    handleDragStart,
    handleDragEnd,
    handleDragOver,
  } = useCurriculumDragDrop({
    allChapters,
    handleChapterReorder,
    handleLessonReorder,
  });

  const preventExpandCollapse: Modifier = ({ transform }) => {
    return {
      ...transform,
      scaleX: 1,
      scaleY: 1,
    };
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4">
        {[...new Array(3)].map((_, idx) => (
          <div
            key={idx}
            className="animate-pulse space-y-2 rounded border border-neutral-700 p-4"
          >
            <div className="h-4 w-1/3 rounded bg-neutral-700" />
            <div className="space-y-1">
              <div className="h-3 w-3/4 rounded bg-neutral-700" />
              <div className="h-3 w-1/2 rounded bg-neutral-700" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error)
    return <div>Error loading curriculum: {(error as Error).message}</div>;

  return (
    <div
      className={`mx-auto max-w-6xl ${isDragging ? 'is-dragging' : ''} ${isDropAnimating ? 'is-drop-animating' : ''}`}
    >
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragOver={handleDragOver}
        modifiers={[preventExpandCollapse]}
      >
        <SortableContext
          items={allChapters.map((chapter) => `chapter-${chapter.id}`)}
          strategy={verticalListSortingStrategy}
        >
          <ChapterList
            chapters={allChapters}
            onAddChapter={handleAddChapter}
            onUpdateChapter={handleUpdateChapter}
            onDeleteChapter={handleDeleteChapter}
            onAddLesson={handleAddLesson}
            onUpdateLesson={handleUpdateLesson}
            onDeleteLesson={handleDeleteLesson}
            onToggleLesson={handleToggleLesson}
            onSelectContent={handleSelectContent}
            onLessonDescription={handleLessonDescription}
            onLessonResources={handleLessonResources}
            onLessonDescriptionSave={handleLessonDescriptionSave}
            onToggleLessonExpand={handleToggleLessonExpand}
            onUpdateStatus={handleUpdateStatus}
            onCancel={handleCancelChapter}
            isDragging={isDragging}
          />
        </SortableContext>
        <DragOverlay
          dropAnimation={{
            duration: 300,
            easing: 'cubic-bezier(0.25, 1, 0.5, 1)',
            sideEffects: defaultDropAnimationSideEffects({
              styles: {
                active: {
                  opacity: '0.5',
                },
              },
            }),
          }}
        >
          {draggedItem && (
            <div className="drag-overlay-item">
              {draggedItem.type === 'chapter' ? (
                <div className="rounded-md border bg-background p-3 shadow-md">
                  <div className="flex items-center">
                    <span className="mr-2 font-medium text-sm">
                      Chapter{' '}
                      {(draggedItem.content as Chapter).displayOrder + 1}:
                    </span>
                    <span className="text-sm">
                      {(draggedItem.content as Chapter).title}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="rounded-md border bg-background p-3 shadow-md">
                  <div className="flex items-center">
                    <span className="mr-2 font-medium text-sm">
                      Lesson {(draggedItem.content as Lesson).displayOrder + 1}:
                    </span>
                    <span className="text-sm">
                      {(draggedItem.content as Lesson).title}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </DragOverlay>
      </DndContext>
      {allChapters.length === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-md border border-dashed p-8 text-center">
          <h3 className="mb-2 font-medium text-lg">No Chapters Yet</h3>
          <p className="mb-4 text-muted-foreground text-sm">
            Start building your curriculum by adding your first chapter.
          </p>
          <Button
            variant="default"
            size="sm"
            onClick={() => handleAddChapter()}
          >
            <Plus size={16} className="mr-1" /> Add Chapter
          </Button>
        </div>
      ) : (
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleAddChapter()}
          className="mt-4 text-white"
        >
          <Plus size={16} className="mr-1" /> Chapter
        </Button>
      )}
    </div>
  );
}
