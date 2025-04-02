'use client';

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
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

import { Loader } from '@/components/global/loader';
import { useChapters } from '@/hooks/course-chapters';
import type { BaseCourseChapter, BaseCourseLesson } from '@/types/course';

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
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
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
  } = useLessonActions({
    courseId,
    allChapters,
    pendingLessons,
    setPendingLessons,
    setLessonState,
    toggleLessonExpand,
  });

  const { isDragging, handleDragStart, handleDragEnd } = useCurriculumDragDrop({
    allChapters,
    handleChapterReorder,
    handleLessonReorder,
  });

  if (error)
    return <div>Error loading curriculum: {(error as Error).message}</div>;

  return (
    <Loader loading={isLoading}>
      <div className={`mx-auto max-w-4xl ${isDragging ? 'is-dragging' : ''}`}>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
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
              onLessonResourcesSave={handleLessonResourcesSave}
              onToggleLessonExpand={handleToggleLessonExpand}
              onCancel={handleCancelChapter}
              isDragging={isDragging}
            />
          </SortableContext>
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
    </Loader>
  );
}
