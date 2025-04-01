'use client';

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
import { useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useCallback, useState } from 'react';
import { ChapterItem } from './chapter-item';
import { HoverAddButton } from './hover-add-button';
import type { Chapter, Lesson, LessonState } from './types';

type UIState = {
  editingChapterId: string | null;
  lessonStates: Record<string, LessonState>;
  expandedLessonIds: Set<string>;
};

export function CurriculumBuilder() {
  const { courseId } = useParams<{ courseId: string }>();
  const queryClient = useQueryClient();

  const {
    data: courseChapters,
    isLoading,
    error,
  } = useChapters({
    courseId,
    includeLessons: true,
  });
  const [uiState, setUIState] = useState<UIState>({
    editingChapterId: null,
    lessonStates: {},
    expandedLessonIds: new Set(),
  });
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

  const allChapters: Chapter[] = [
    ...(courseChapters || []).map((courseChapter) => {
      const fetchedLessons = (courseChapter.lessons || []).map(
        (courseLesson) => {
          const state: LessonState =
            uiState.lessonStates[courseLesson.id] || 'view';
          return {
            id: courseLesson.id,
            title: courseLesson.title,
            description: courseLesson.description || '',
            contentType: courseLesson.contentType,
            displayOrder: courseLesson.displayOrder,
            isFreePreview: courseLesson.isFreePreview,
            durationSeconds: courseLesson.durationSeconds,
            content: courseLesson.content,
            state,
            isExpanded: uiState.expandedLessonIds.has(courseLesson.id),
            resources: [],
          };
        }
      );
      const tempLessons = pendingLessons[courseChapter.id] || [];
      return {
        id: courseChapter.id,
        title: courseChapter.title,
        description: courseChapter.description || '',
        displayOrder: courseChapter.displayOrder,
        lessons: [...fetchedLessons, ...tempLessons].sort(
          (a, b) => a.displayOrder - b.displayOrder
        ),
        isEditing: uiState.editingChapterId === courseChapter.id,
      };
    }),
    ...pendingChapters.map((pendingChapter) => ({
      ...pendingChapter,
      lessons: pendingLessons[pendingChapter.id] || [],
    })),
  ].sort((a, b) => a.displayOrder - b.displayOrder);

  const handleAddChapter = useCallback(
    (afterChapterId?: string) => {
      const tempId = `new-chapter-${Date.now()}`;
      const displayOrder = afterChapterId
        ? (allChapters.find((c) => c.id === afterChapterId)?.displayOrder ||
            0) + 1
        : allChapters.length;
      const newChapter: Chapter = {
        id: tempId,
        title: '',
        description: '',
        displayOrder,
        lessons: [],
        isEditing: true,
      };
      setPendingChapters((prev) => [...prev, newChapter]);
      setUIState((prev) => ({ ...prev, editingChapterId: tempId }));
    },
    [allChapters]
  );

  const handleUpdateChapter = useCallback(
    (id: string, updates: Partial<Chapter>) => {
      if (id.startsWith('new-')) {
        const { title, description, displayOrder } = updates;
        if (!title) return;
        createChapterMutation.mutate(
          { title, description, displayOrder },
          {
            onSuccess: () => {
              setPendingChapters((prev) => prev.filter((c) => c.id !== id));
              setUIState((prev) => ({ ...prev, editingChapterId: null }));
            },
            onError: () => {
              setPendingChapters((prev) => prev.filter((c) => c.id !== id));
            },
          }
        );
      } else {
        const { isEditing, ...dataUpdates } = updates;
        if (isEditing !== undefined) {
          setUIState((prev) => ({
            ...prev,
            editingChapterId: isEditing ? id : null,
          }));
        }
        if (Object.keys(dataUpdates).length > 0) {
          updateChapterMutation.mutate({ chapterId: id, updates: dataUpdates });
        }
      }
    },
    [createChapterMutation, updateChapterMutation]
  );

  const handleCancelChapter = useCallback((id: string) => {
    if (id.startsWith('new-')) {
      setPendingChapters((prev) => prev.filter((c) => c.id !== id));
    }
    setUIState((prev) => ({ ...prev, editingChapterId: null }));
  }, []);

  const handleAddLesson = useCallback(
    (chapterId: string, afterLessonId?: string) => {
      const tempId = `new-lesson-${Date.now()}`;
      const chapter = allChapters.find((c) => c.id === chapterId);
      const displayOrder = afterLessonId
        ? (chapter?.lessons.find((l) => l.id === afterLessonId)?.displayOrder ||
            0) + 1
        : chapter?.lessons.length || 0;
      const newLesson: Lesson = {
        id: tempId,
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
      setUIState((prev) => ({ ...prev, editingLessonId: tempId }));
    },
    [allChapters]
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
          {
            chapterId,
            title,
            contentType,
            displayOrder,
            isFreePreview,
          },
          {
            onSuccess: () => {
              setPendingLessons((prev) => ({
                ...prev,
                [chapterId]:
                  prev[chapterId]?.filter((l) => l.id !== lessonId) || [],
              }));
              setUIState((prev) => ({
                ...prev,
                lessonStates: {
                  ...prev.lessonStates,
                  [lessonId]: 'view',
                },
              }));
            },
            onError: () => {
              setPendingLessons((prev) => ({
                ...prev,
                [chapterId]:
                  prev[chapterId]?.filter((l) => l.id !== lessonId) || [],
              }));
            },
          }
        );
      } else {
        const { state, isExpanded, resources, ...dataUpdates } = updates;
        if (state) {
          setUIState((prev) => ({
            ...prev,
            lessonStates: {
              ...prev.lessonStates,
              [lessonId]: state,
            },
          }));
        }
        if (isExpanded !== undefined) {
          setUIState((prev) => {
            const newExpanded = new Set(prev.expandedLessonIds);
            isExpanded
              ? newExpanded.add(lessonId)
              : newExpanded.delete(lessonId);
            return { ...prev, expandedLessonIds: newExpanded };
          });
        }
        if (Object.keys(dataUpdates).length > 0) {
          updateLessonMutation.mutate({
            chapterId,
            lessonId,
            updates: dataUpdates,
          });
        }
      }
    },
    [createLessonMutation, updateLessonMutation, pendingLessons]
  );

  const handleToggleLesson = useCallback(
    (chapterId: string, lessonId: string) => {
      if (lessonId.startsWith('new-')) {
        setPendingLessons((prev) => ({
          ...prev,
          [chapterId]: prev[chapterId]?.filter((l) => l.id !== lessonId) || [],
        }));
        setUIState((prev) => ({
          ...prev,
          lessonStates: {
            ...prev.lessonStates,
            [lessonId]: 'view',
          },
        }));
      } else {
        const lesson = allChapters
          .find((c) => c.id === chapterId)
          ?.lessons.find((l) => l.id === lessonId);
        handleUpdateLesson(chapterId, lessonId, {
          state: lesson?.state === 'view' ? 'edit' : 'view',
        });
      }
    },
    [allChapters, handleUpdateLesson]
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  const handleDragEnd = useCallback(
    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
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
      const [overType, overItemId] = overId.split('-');

      if (activeType === 'chapter') {
        const oldIndex = allChapters.findIndex((c) => c.id === activeItemId);
        const newIndex = allChapters.findIndex((c) => c.id === overItemId);
        if (oldIndex !== newIndex) {
          reorderChapterMutation.mutate({
            chapterId: activeItemId,
            newDisplayOrder: newIndex,
          });
        }
      } else if (activeType === 'lesson') {
        const sourceChapter = allChapters.find((c) =>
          c.lessons.some((l) => l.id === activeItemId)
        );
        const targetChapter =
          allChapters.find((c) => c.lessons.some((l) => l.id === overItemId)) ||
          allChapters.find((c) => c.id === overItemId);
        if (!sourceChapter || !targetChapter) return;

        if (sourceChapter.id === targetChapter.id) {
          let newDisplayOrder: number | undefined;
          if (overType === 'lesson') {
            newDisplayOrder = sourceChapter.lessons.findIndex(
              (l) => l.id === overItemId
            );
          } else if (overType === 'chapter') {
            newDisplayOrder = sourceChapter.lessons.length; // Move to end
          }
          if (
            newDisplayOrder !== undefined &&
            newDisplayOrder >= 0 &&
            newDisplayOrder !==
              sourceChapter.lessons.findIndex((l) => l.id === activeItemId)
          ) {
            reorderLessonMutation.mutate({
              chapterId: sourceChapter.id,
              lessonId: activeItemId,
              newDisplayOrder,
            });
          }
        } else {
          const lesson = sourceChapter.lessons.find(
            (l) => l.id === activeItemId
          );
          if (!lesson) return;
          const insertIndex =
            overType === 'lesson'
              ? (targetChapter.lessons.find((l) => l.id === overItemId)
                  ?.displayOrder || 0) + 1
              : targetChapter.lessons.length;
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
      }
    },
    [
      allChapters,
      courseId,
      queryClient,
      reorderChapterMutation,
      reorderLessonMutation,
      deleteLessonMutation,
      createLessonMutation,
    ]
  );

  const handleDeleteChapter = useCallback(
    (id: string) => deleteChapterMutation.mutate(id),
    [deleteChapterMutation]
  );

  const handleDeleteLesson = useCallback(
    (chapterId: string, lessonId: string) =>
      deleteLessonMutation.mutate({ chapterId, lessonId }),
    [deleteLessonMutation]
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

  const handleDragStart = useCallback(() => setIsDragging(true), []);

  if (isLoading) return <div>Loading curriculum...</div>;
  if (error)
    return <div>Error loading curriculum: {(error as Error).message}</div>;

  return (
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
          <div className="space-y-2">
            {allChapters.map((chapter, index) => (
              <div key={chapter.id} className="chapter-container">
                <ChapterItem
                  chapter={chapter}
                  chapterIndex={index}
                  onUpdate={handleUpdateChapter}
                  onDelete={handleDeleteChapter}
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
                {index < allChapters.length - 1 && (
                  <HoverAddButton
                    onClick={() => handleAddChapter(chapter.id)}
                    type="chapter"
                  />
                )}
              </div>
            ))}
          </div>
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
            <Plus size={16} className="mr-1" />
            Add Chapter
          </Button>
        </div>
      ) : (
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleAddChapter()}
          className="mt-4 text-white"
        >
          <Plus size={16} className="mr-1" />
          Chapter
        </Button>
      )}
    </div>
  );
}
