'use client';

import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { useReducer } from 'react';
import { type Chapter, ContentType, type Lesson } from './types';

// State definition
type State = {
  chapters: Chapter[];
  activeId: string | null;
  isDragging: boolean;
};

type Action =
  | { type: 'START_DRAG'; payload: string }
  | { type: 'END_DRAG' }
  | { type: 'ADD_CHAPTER'; payload: { afterChapterId?: string } }
  | {
      type: 'UPDATE_CHAPTER';
      payload: { id: string; updates: Partial<Chapter> };
    }
  | { type: 'DELETE_CHAPTER'; payload: { id: string } }
  | {
      type: 'ADD_LESSON';
      payload: { chapterId: string; afterLessonId?: string };
    }
  | {
      type: 'UPDATE_LESSON';
      payload: {
        chapterId: string;
        lessonId: string;
        updates: Partial<Lesson>;
      };
    }
  | { type: 'DELETE_LESSON'; payload: { chapterId: string; lessonId: string } }
  | { type: 'REORDER_CHAPTERS'; payload: { activeId: string; overId: string } }
  | {
      type: 'REORDER_LESSONS';
      payload: {
        chapterId: string;
        activeLessonId: string;
        overLessonId: string;
      };
    }
  | {
      type: 'MOVE_LESSON';
      payload: {
        lessonId: string;
        sourceChapterId: string;
        targetChapterId: string;
        overLessonId?: string;
      };
    };

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
function curriculumReducer(state: State, action: Action): State {
  switch (action.type) {
    case 'START_DRAG':
      return { ...state, activeId: action.payload, isDragging: true };
    case 'END_DRAG':
      return { ...state, activeId: null, isDragging: false };
    case 'ADD_CHAPTER': {
      const { afterChapterId } = action.payload;
      const maxDisplayOrder = Math.max(
        ...state.chapters.map((c) => c.displayOrder),
        -1
      );
      const newChapter: Chapter = {
        id: `chapter-${Date.now()}`,
        title: 'New Chapter',
        description: '',
        displayOrder: maxDisplayOrder + 1,
        isEditing: true,
        lessons: [],
      };
      let newChapters = [...state.chapters];
      if (afterChapterId) {
        const index = newChapters.findIndex((c) => c.id === afterChapterId);
        if (index !== -1) {
          newChapters.splice(index + 1, 0, newChapter);
          newChapters = newChapters.map((c, idx) => ({
            ...c,
            displayOrder: idx,
          }));
        } else {
          newChapters.push(newChapter);
        }
      } else {
        newChapters.push(newChapter);
      }
      return { ...state, chapters: newChapters };
    }
    case 'UPDATE_CHAPTER': {
      const { id, updates } = action.payload;
      return {
        ...state,
        chapters: state.chapters.map((c) =>
          c.id === id ? { ...c, ...updates } : c
        ),
      };
    }
    case 'DELETE_CHAPTER': {
      const { id } = action.payload;
      return {
        ...state,
        chapters: state.chapters.filter((c) => c.id !== id),
      };
    }
    case 'ADD_LESSON': {
      const { chapterId, afterLessonId } = action.payload;
      return {
        ...state,
        chapters: state.chapters.map((chapter) => {
          if (chapter.id !== chapterId) return chapter;
          const maxDisplayOrder = Math.max(
            ...chapter.lessons.map((l) => l.displayOrder),
            -1
          );
          const newLesson: Lesson = {
            id: `lesson-${Date.now()}`,
            title: 'New Lesson',
            description: '',
            contentType: ContentType.VIDEO,
            displayOrder: maxDisplayOrder + 1,
            state: 'edit',
            resources: [],
            isExpanded: false,
          };
          let newLessons = [...chapter.lessons];
          if (afterLessonId) {
            const index = newLessons.findIndex((l) => l.id === afterLessonId);
            if (index !== -1) {
              newLessons.splice(index + 1, 0, newLesson);
              newLessons = newLessons.map((l, idx) => ({
                ...l,
                displayOrder: idx,
              }));
            } else {
              newLessons.push(newLesson);
            }
          } else {
            newLessons.push(newLesson);
          }
          return { ...chapter, lessons: newLessons };
        }),
      };
    }
    case 'UPDATE_LESSON': {
      const { chapterId, lessonId, updates } = action.payload;
      return {
        ...state,
        chapters: state.chapters.map((chapter) =>
          chapter.id === chapterId
            ? {
                ...chapter,
                lessons: chapter.lessons.map((lesson) =>
                  lesson.id === lessonId ? { ...lesson, ...updates } : lesson
                ),
              }
            : chapter
        ),
      };
    }
    case 'DELETE_LESSON': {
      const { chapterId, lessonId } = action.payload;
      return {
        ...state,
        chapters: state.chapters.map((chapter) =>
          chapter.id === chapterId
            ? {
                ...chapter,
                lessons: chapter.lessons
                  .filter((lesson) => lesson.id !== lessonId)
                  .map((l, idx) => ({ ...l, displayOrder: idx })),
              }
            : chapter
        ),
      };
    }
    case 'REORDER_CHAPTERS': {
      const { activeId, overId } = action.payload;
      const oldIndex = state.chapters.findIndex((c) => c.id === activeId);
      const newIndex = state.chapters.findIndex((c) => c.id === overId);
      if (oldIndex === -1 || newIndex === -1) return state;
      const newChapters = arrayMove(state.chapters, oldIndex, newIndex).map(
        (c, idx) => ({
          ...c,
          displayOrder: idx,
        })
      );
      return { ...state, chapters: newChapters };
    }
    case 'REORDER_LESSONS': {
      const { chapterId, activeLessonId, overLessonId } = action.payload;
      return {
        ...state,
        chapters: state.chapters.map((chapter) => {
          if (chapter.id !== chapterId) return chapter;
          const oldIndex = chapter.lessons.findIndex(
            (l) => l.id === activeLessonId
          );
          const newIndex = chapter.lessons.findIndex(
            (l) => l.id === overLessonId
          );
          if (oldIndex === -1 || newIndex === -1) return chapter;
          const newLessons = arrayMove(chapter.lessons, oldIndex, newIndex).map(
            (l, idx) => ({
              ...l,
              displayOrder: idx,
            })
          );
          return { ...chapter, lessons: newLessons };
        }),
      };
    }
    case 'MOVE_LESSON': {
      const { lessonId, sourceChapterId, targetChapterId, overLessonId } =
        action.payload;
      const sourceIndex = state.chapters.findIndex(
        (c) => c.id === sourceChapterId
      );
      const targetIndex = state.chapters.findIndex(
        (c) => c.id === targetChapterId
      );
      if (sourceIndex === -1 || targetIndex === -1) return state;
      const sourceChapter = state.chapters[sourceIndex];
      const targetChapter = state.chapters[targetIndex];
      const lessonIndex = sourceChapter.lessons.findIndex(
        (l) => l.id === lessonId
      );
      if (lessonIndex === -1) return state;
      const lessonToMove = { ...sourceChapter.lessons[lessonIndex] };
      const newSourceLessons = sourceChapter.lessons
        .filter((l) => l.id !== lessonId)
        .map((l, idx) => ({ ...l, displayOrder: idx }));
      let newTargetLessons = [...targetChapter.lessons];
      if (overLessonId) {
        const overIndex = newTargetLessons.findIndex(
          (l) => l.id === overLessonId
        );
        if (overIndex !== -1) {
          newTargetLessons.splice(overIndex, 0, lessonToMove);
        } else {
          newTargetLessons.push(lessonToMove);
        }
      } else {
        newTargetLessons.push(lessonToMove);
      }
      newTargetLessons = newTargetLessons.map((l, idx) => ({
        ...l,
        displayOrder: idx,
      }));
      const newChapters = [...state.chapters];
      newChapters[sourceIndex] = {
        ...sourceChapter,
        lessons: newSourceLessons,
      };
      newChapters[targetIndex] = {
        ...targetChapter,
        lessons: newTargetLessons,
      };
      return { ...state, chapters: newChapters };
    }
    default:
      return state;
  }
}

export function useCurriculum(initialChapters: Chapter[]) {
  const initialState: State = {
    chapters: initialChapters,
    activeId: null,
    isDragging: false,
  };

  const [state, dispatch] = useReducer(curriculumReducer, initialState);
  const { chapters, activeId, isDragging } = state;

  // Chapter handlers
  const handleAddChapter = (afterChapterId?: string) => {
    dispatch({ type: 'ADD_CHAPTER', payload: { afterChapterId } });
  };

  const handleUpdateChapter = (id: string, updates: Partial<Chapter>) => {
    dispatch({ type: 'UPDATE_CHAPTER', payload: { id, updates } });
  };

  const handleDeleteChapter = (id: string) => {
    dispatch({ type: 'DELETE_CHAPTER', payload: { id } });
  };

  // Lesson handlers
  const handleAddLesson = (chapterId: string, afterLessonId?: string) => {
    dispatch({ type: 'ADD_LESSON', payload: { chapterId, afterLessonId } });
  };

  const handleUpdateLesson = (
    chapterId: string,
    lessonId: string,
    updates: Partial<Lesson>
  ) => {
    dispatch({
      type: 'UPDATE_LESSON',
      payload: { chapterId, lessonId, updates },
    });
  };

  const handleDeleteLesson = (chapterId: string, lessonId: string) => {
    dispatch({ type: 'DELETE_LESSON', payload: { chapterId, lessonId } });
  };

  const handleToggleLesson = (chapterId: string, lessonId: string) => {
    const chapter = chapters.find((c) => c.id === chapterId);
    const lesson = chapter?.lessons.find((l) => l.id === lessonId);
    if (lesson) {
      handleUpdateLesson(chapterId, lessonId, {
        state: lesson.state === 'view' ? 'edit' : 'view',
      });
    }
  };

  const handleToggleLessonExpand = (chapterId: string, lessonId: string) => {
    const chapter = chapters.find((c) => c.id === chapterId);
    const lesson = chapter?.lessons.find((l) => l.id === lessonId);
    if (lesson) {
      handleUpdateLesson(chapterId, lessonId, {
        isExpanded: !lesson.isExpanded,
      });
    }
  };

  const handleSelectContent = (
    chapterId: string,
    lessonId: string,
    contentType?: string
  ) => {
    const updates: Partial<Lesson> = { state: 'content-select' };
    if (contentType) updates.contentType = contentType as ContentType;
    handleUpdateLesson(chapterId, lessonId, updates);
  };

  const handleLessonDescription = (chapterId: string, lessonId: string) => {
    handleUpdateLesson(chapterId, lessonId, { state: 'description' });
  };

  const handleLessonResources = (chapterId: string, lessonId: string) => {
    handleUpdateLesson(chapterId, lessonId, { state: 'resources' });
  };

  const handleLessonDescriptionSave = (
    chapterId: string,
    lessonId: string,
    description: string
  ) => {
    handleUpdateLesson(chapterId, lessonId, { description, state: 'view' });
  };

  const handleLessonResourcesSave = (
    chapterId: string,
    lessonId: string,
    resources: Lesson['resources']
  ) => {
    handleUpdateLesson(chapterId, lessonId, { resources, state: 'view' });
  };

  // Drag-and-drop handlers
  const handleDragStart = (event: DragStartEvent) => {
    dispatch({ type: 'START_DRAG', payload: event.active.id as string });
  };

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) {
      dispatch({ type: 'END_DRAG' });
      return;
    }

    const activeIdStr = active.id as string;
    const overIdStr = over.id as string;
    const [activeType, ...activeRest] = activeIdStr.split('-');
    const [overType, ...overRest] = overIdStr.split('-');
    const activeItemId = activeRest.join('-');
    const overItemId = overRest.join('-');

    try {
      if (activeType === 'chapter') {
        dispatch({
          type: 'REORDER_CHAPTERS',
          payload: { activeId: activeItemId, overId: overItemId },
        });
      } else if (activeType === 'lesson') {
        const sourceChapter = chapters.find((c) =>
          c.lessons.some((l) => l.id === activeItemId)
        );
        if (!sourceChapter) throw new Error('Source chapter not found');
        const sourceChapterId = sourceChapter.id;

        if (overType === 'lesson') {
          const targetChapter = chapters.find((c) =>
            c.lessons.some((l) => l.id === overItemId)
          );
          if (!targetChapter) throw new Error('Target chapter not found');
          const targetChapterId = targetChapter.id;
          if (sourceChapterId === targetChapterId) {
            dispatch({
              type: 'REORDER_LESSONS',
              payload: {
                chapterId: sourceChapterId,
                activeLessonId: activeItemId,
                overLessonId: overItemId,
              },
            });
          } else {
            dispatch({
              type: 'MOVE_LESSON',
              payload: {
                lessonId: activeItemId,
                sourceChapterId,
                targetChapterId,
                overLessonId: overItemId,
              },
            });
          }
        } else if (overType === 'chapter') {
          dispatch({
            type: 'MOVE_LESSON',
            payload: {
              lessonId: activeItemId,
              sourceChapterId,
              targetChapterId: overItemId,
            },
          });
        }
      }
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.error('Drag-and-drop error:', error);
    }
    dispatch({ type: 'END_DRAG' });
  };

  return {
    chapters,
    activeId,
    isDragging,
    handleAddChapter,
    handleUpdateChapter,
    handleDeleteChapter,
    handleAddLesson,
    handleUpdateLesson,
    handleDeleteLesson,
    handleToggleLesson,
    handleToggleLessonExpand,
    handleSelectContent,
    handleLessonDescription,
    handleLessonResources,
    handleLessonDescriptionSave,
    handleLessonResourcesSave,
    handleDragStart,
    handleDragEnd,
  };
}
