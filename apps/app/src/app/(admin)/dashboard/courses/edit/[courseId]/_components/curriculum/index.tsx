'use client';

import { Loader } from '@/components/global/loader';
import {
  useChapters,
  useCreateChapter,
  useDeleteChapter,
  useReorderChapter,
  useUpdateChapter,
} from '@/hooks/course-chapters';
import {
  useCreateLesson,
  useDeleteLesson,
  useReorderLesson,
  useUpdateLesson,
} from '@/hooks/course-lessons';
import { ContentType } from '@/types';
import type { BaseCourseChapter, BaseCourseLesson } from '@/types/course';
import {
  DndContext,
  type DragEndEvent,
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
import { toast } from '@learnify/design-system/components/ui/sonner';
import { Plus } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';
import { ChapterList } from './chapter-item/chapter-list';
import { useCurriculumUIState } from './hooks/use-curriculum-state';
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
  const [isDragging, setIsDragging] = useState(false);

  const createChapterMutation = useCreateChapter({ courseId });
  const updateChapterMutation = useUpdateChapter({ courseId });
  const deleteChapterMutation = useDeleteChapter({ courseId });
  const createLessonMutation = useCreateLesson(courseId);
  const updateLessonMutation = useUpdateLesson(courseId);
  const deleteLessonMutation = useDeleteLesson(courseId);
  const reorderChapterMutation = useReorderChapter({ courseId });
  const reorderLessonMutation = useReorderLesson({ courseId });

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

  // Chapter Handlers
  const handleAddChapter = useCallback(
    (afterChapterId?: string) => {
      const tempId = `new-chapter-${Date.now()}`;
      const displayOrder = afterChapterId
        ? (allChapters.find((c) => c.id === afterChapterId)?.displayOrder ||
            0) + 1
        : allChapters.length;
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
    [allChapters, courseId, setEditingChapterId]
  );

  const handleUpdateChapter = useCallback(
    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
    (id: string, updates: Partial<Chapter>) => {
      if (id.startsWith('new-')) {
        const { title, description, displayOrder } = updates;
        if (!title) return;
        createChapterMutation.mutate(
          { title, description, displayOrder },
          {
            onSuccess: () => {
              setPendingChapters((prev) => prev.filter((c) => c.id !== id));
              setEditingChapterId(null);
            },
            onError: () =>
              setPendingChapters((prev) => prev.filter((c) => c.id !== id)),
          }
        );
      } else {
        const { isEditing, ...dataUpdates } = updates;
        if (isEditing !== undefined) setEditingChapterId(isEditing ? id : null);
        if (Object.keys(dataUpdates).length > 0)
          updateChapterMutation.mutate({ chapterId: id, updates: dataUpdates });
      }
    },
    [createChapterMutation, updateChapterMutation, setEditingChapterId]
  );

  const handleCancelChapter = useCallback(
    (id: string) => {
      if (id.startsWith('new-'))
        setPendingChapters((prev) => prev.filter((c) => c.id !== id));
      setEditingChapterId(null);
    },
    [setEditingChapterId]
  );

  const handleDeleteChapter = useCallback(
    (id: string) => deleteChapterMutation.mutate(id),
    [deleteChapterMutation]
  );

  // Lesson Handlers
  const handleAddLesson = useCallback(
    (chapterId: string, afterLessonId?: string) => {
      const tempId = `new-lesson-${Date.now()}`;
      const chapter = allChapters.find((c) => c.id === chapterId);
      const displayOrder = afterLessonId
        ? (chapter?.lessons?.find((l) => l.id === afterLessonId)
            ?.displayOrder || 0) + 1
        : chapter?.lessons?.length || 0;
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
    [allChapters, setLessonState]
  );

  const handleUpdateLesson = useCallback(
    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
    (chapterId: string, lessonId: string, updates: Partial<Lesson>) => {
      if (lessonId.startsWith('new-')) {
        const { title, displayOrder, isFreePreview } = updates;
        if (!title) return;
        const lesson = Object.values(pendingLessons)
          .flat()
          .find((l) => l.id === lessonId);
        const contentType = lesson?.contentType || ContentType.VIDEO;
        createLessonMutation.mutate(
          { chapterId, title, contentType, displayOrder, isFreePreview },
          {
            onSuccess: () => {
              setPendingLessons((prev) => ({
                ...prev,
                [chapterId]:
                  prev[chapterId]?.filter((l) => l.id !== lessonId) || [],
              }));
              setLessonState(lessonId, 'view');
            },
            onError: () =>
              setPendingLessons((prev) => ({
                ...prev,
                [chapterId]:
                  prev[chapterId]?.filter((l) => l.id !== lessonId) || [],
              })),
          }
        );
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
    [allChapters, handleUpdateLesson, setLessonState]
  );

  // Drag-and-Drop Handlers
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
        const lesson = sourceChapter.lessons.find((l) => l.id === activeId);
        if (!lesson) return;
        const insertIndex =
          targetChapter.lessons.find((l) => l.id === overId)?.displayOrder ||
          targetChapter.lessons.length;
        deleteLessonMutation.mutate(
          { chapterId: sourceChapter.id, lessonId: lesson.id },
          {
            onSuccess: () => {
              createLessonMutation.mutate({
                chapterId: targetChapter.id,
                title: lesson.title,
                contentType: lesson.contentType,
                displayOrder: insertIndex,
                description: lesson.description,
                content: lesson.content,
                durationSeconds: lesson.durationSeconds,
                isFreePreview: lesson.isFreePreview,
              });
            },
          }
        );
      }
    },
    [reorderLessonMutation, deleteLessonMutation, createLessonMutation]
  );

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
        if (sourceChapter && targetChapter)
          handleLessonReorder(
            activeItemId,
            overItemId,
            sourceChapter,
            targetChapter
          );
      }
    },
    [allChapters, handleChapterReorder, handleLessonReorder]
  );

  const handleDragStart = useCallback(() => setIsDragging(true), []);

  // Additional Lesson Handlers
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
